using NSubstitute;
using ResolveX.Application.DTOs.Auth;
using ResolveX.Application.Interfaces;
using ResolveX.Application.Services;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;

namespace ResolveX.Tests.Services;

public class SessionServiceTests
{
    private readonly ITokenService _tokens = Substitute.For<ITokenService>();
    private readonly IRefreshTokenRepository _refreshTokens = Substitute.For<IRefreshTokenRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();

    public SessionServiceTests()
    {
        _tokens.HashRefreshToken(Arg.Any<string>()).Returns(call => "hash-of-" + call.Arg<string>());
        _tokens.GenerateToken(Arg.Any<UserInfoDto>()).Returns(("access-token", DateTime.UtcNow.AddMinutes(60)));
        _tokens.GenerateRefreshToken().Returns(("new-refresh", "hash-of-new-refresh", DateTime.UtcNow.AddDays(7)));

        _users.GetSummaryAsync("user-1").Returns(new UserSummary
        {
            Id = "user-1", FullName = "Test User", Email = "user@company.com", IsActive = true,
            Roles = { "Employee", "ITSupport" }
        });
    }

    private SessionService CreateService() => new(_tokens, _refreshTokens, _users);

    private static RefreshToken Stored(
        string raw = "old",
        DateTime? expiresAt = null,
        DateTime? revokedAt = null,
        string? replacedBy = null) => new()
    {
        Id = 7,
        UserId = "user-1",
        TokenHash = "hash-of-" + raw,
        ExpiresAt = expiresAt ?? DateTime.UtcNow.AddDays(3),
        RevokedAt = revokedAt,
        ReplacedByTokenHash = replacedBy
    };

    private void ReturnStored(RefreshToken? token, string raw = "old") =>
        _refreshTokens.GetByHashAsync("hash-of-" + raw).Returns(token);

    // ------------------------------------------------------------ starting a session

    [Fact]
    public async Task Starting_a_session_stores_only_the_hash_and_returns_both_tokens()
    {
        var user = new UserInfoDto { Id = "user-1", FullName = "Test User", Email = "user@company.com" };

        var result = await CreateService().StartSessionAsync(user);

        Assert.True(result.Succeeded);
        Assert.Equal("access-token", result.Token);
        Assert.Equal("new-refresh", result.RefreshToken);

        await _refreshTokens.Received(1).AddAsync(Arg.Is<RefreshToken>(t =>
            t.UserId == "user-1" && t.TokenHash == "hash-of-new-refresh" && t.TokenHash != "new-refresh"));
    }

    // ------------------------------------------------------------ refreshing

    [Fact]
    public async Task An_unknown_refresh_token_is_rejected()
    {
        ReturnStored(null);

        var result = await CreateService().RefreshAsync("old");

        Assert.False(result.Succeeded);
        await _refreshTokens.DidNotReceive().RevokeAllForUserAsync(Arg.Any<string>());
    }

    [Fact]
    public async Task A_valid_refresh_token_is_exchanged_for_a_new_pair_with_current_roles()
    {
        ReturnStored(Stored());
        _refreshTokens.TryRevokeAsync(7, "hash-of-new-refresh", Arg.Any<DateTime>()).Returns(true);

        var result = await CreateService().RefreshAsync("old");

        Assert.True(result.Succeeded);
        Assert.Equal("new-refresh", result.RefreshToken);
        Assert.Equal("access-token", result.Token);
        Assert.Contains("ITSupport", result.User!.Roles);   // roles come from the database

        await _refreshTokens.Received(1).AddAsync(Arg.Is<RefreshToken>(t => t.TokenHash == "hash-of-new-refresh"));
    }

    [Fact]
    public async Task An_expired_refresh_token_is_rejected()
    {
        ReturnStored(Stored(expiresAt: DateTime.UtcNow.AddMinutes(-1)));

        var result = await CreateService().RefreshAsync("old");

        Assert.False(result.Succeeded);
        await _refreshTokens.DidNotReceive().AddAsync(Arg.Any<RefreshToken>());
    }

    [Fact]
    public async Task Reusing_an_old_refresh_token_ends_every_session_of_the_user()
    {
        // Used (and replaced) two hours ago: it should never appear again.
        ReturnStored(Stored(revokedAt: DateTime.UtcNow.AddHours(-2), replacedBy: "hash-of-something"));

        var result = await CreateService().RefreshAsync("old");

        Assert.False(result.Succeeded);
        await _refreshTokens.Received(1).RevokeAllForUserAsync("user-1");
    }

    [Fact]
    public async Task A_token_used_a_moment_ago_is_rejected_without_ending_the_other_sessions()
    {
        // Two browser tabs refreshing at once: the second one is refused, but nothing is revoked.
        ReturnStored(Stored(revokedAt: DateTime.UtcNow.AddSeconds(-5), replacedBy: "hash-of-something"));

        var result = await CreateService().RefreshAsync("old");

        Assert.False(result.Succeeded);
        await _refreshTokens.DidNotReceive().RevokeAllForUserAsync(Arg.Any<string>());
    }

    [Fact]
    public async Task An_inactive_user_cannot_refresh_and_loses_all_sessions()
    {
        ReturnStored(Stored());
        _users.GetSummaryAsync("user-1").Returns(new UserSummary { Id = "user-1", FullName = "Gone", IsActive = false });

        var result = await CreateService().RefreshAsync("old");

        Assert.False(result.Succeeded);
        await _refreshTokens.Received(1).RevokeAllForUserAsync("user-1");
    }

    [Fact]
    public async Task Losing_the_race_to_use_the_token_is_a_rejection_and_no_new_token_is_stored()
    {
        ReturnStored(Stored());
        _refreshTokens.TryRevokeAsync(7, Arg.Any<string?>(), Arg.Any<DateTime>()).Returns(false);

        var result = await CreateService().RefreshAsync("old");

        Assert.False(result.Succeeded);
        await _refreshTokens.DidNotReceive().AddAsync(Arg.Any<RefreshToken>());
    }

    // ------------------------------------------------------------ logout

    [Fact]
    public async Task Logout_revokes_the_token()
    {
        ReturnStored(Stored());

        await CreateService().LogoutAsync("old");

        await _refreshTokens.Received(1).TryRevokeAsync(7, null, Arg.Any<DateTime>());
    }

    [Fact]
    public async Task Logout_with_an_unknown_token_does_nothing_and_does_not_fail()
    {
        ReturnStored(null);

        await CreateService().LogoutAsync("old");

        await _refreshTokens.DidNotReceive().TryRevokeAsync(Arg.Any<int>(), Arg.Any<string?>(), Arg.Any<DateTime>());
    }

    [Fact]
    public async Task Logout_all_revokes_every_refresh_token_for_the_user()
    {
        await CreateService().LogoutAllAsync("user-1");

        await _refreshTokens.Received(1).RevokeAllForUserAsync("user-1");
    }
}