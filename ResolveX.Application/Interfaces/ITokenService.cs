using ResolveX.Application.DTOs.Auth;

namespace ResolveX.Application.Interfaces;

public interface ITokenService
{
    (string Token, DateTime ExpiresAtUtc) GenerateToken(UserInfoDto user);
}