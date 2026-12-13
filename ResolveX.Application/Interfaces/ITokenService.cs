using ResolveX.Application.DTOs.Auth;

namespace ResolveX.Application.Interfaces;

public interface ITokenService
{
    /// <summary>A signed JWT access token for the user.</summary>
    (string Token, DateTime ExpiresAtUtc) GenerateToken(UserInfoDto user);

    /// <summary>A new random refresh token: the token to give the client, its hash to store, and its expiry.</summary>
    (string Token, string TokenHash, DateTime ExpiresAtUtc) GenerateRefreshToken();

    /// <summary>The hash under which a refresh token is stored and looked up.</summary>
    string HashRefreshToken(string token);
}