using Microsoft.EntityFrameworkCore;
using ResolveX.Core.Entities;
using ResolveX.Core.Interfaces;
using ResolveX.Core.Models;
using ResolveX.Infrastructure.Data;

namespace ResolveX.Infrastructure.Repositories;

public class AssetRepository : IAssetRepository
{
    private readonly ApplicationDbContext _context;

    public AssetRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<(List<Asset> Items, int TotalCount)> GetPagedAsync(AssetFilter filter)
    {
        var query = _context.Assets
            .AsNoTracking()
            .Include(a => a.AssignedToUser)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim();
            query = query.Where(a =>
                a.AssetTag.Contains(search)
                || a.Name.Contains(search)
                || (a.SerialNumber != null && a.SerialNumber.Contains(search)));
        }

        if (filter.AssetType.HasValue)
        {
            query = query.Where(a => a.AssetType == filter.AssetType.Value);
        }

        if (filter.Status.HasValue)
        {
            query = query.Where(a => a.Status == filter.Status.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.AssignedToUserId))
        {
            query = query.Where(a => a.AssignedToUserId == filter.AssignedToUserId);
        }

        if (filter.Unassigned == true)
        {
            query = query.Where(a => a.AssignedToUserId == null);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderBy(a => a.AssetTag)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        return (items, totalCount);
    }

    public async Task<List<Asset>> GetAssignedToUserAsync(string userId)
    {
        return await _context.Assets
            .AsNoTracking()
            .Include(a => a.AssignedToUser)
            .Where(a => a.AssignedToUserId == userId)
            .OrderBy(a => a.AssetTag)
            .ToListAsync();
    }

    public async Task<Asset?> GetByIdAsync(int id)
    {
        return await _context.Assets
            .AsNoTracking()
            .Include(a => a.AssignedToUser)
            .FirstOrDefaultAsync(a => a.Id == id);
    }

    public async Task<Asset?> GetByIdForUpdateAsync(int id)
    {
        return await _context.Assets.FirstOrDefaultAsync(a => a.Id == id);
    }

    public async Task<bool> TagExistsAsync(string assetTag, int? excludeId = null)
    {
        return await _context.Assets
            .AnyAsync(a => a.AssetTag == assetTag && (excludeId == null || a.Id != excludeId));
    }

    public async Task<bool> SerialNumberExistsAsync(string serialNumber, int? excludeId = null)
    {
        return await _context.Assets
            .AnyAsync(a => a.SerialNumber == serialNumber && (excludeId == null || a.Id != excludeId));
    }

    public async Task<bool> HasTicketsAsync(int assetId)
    {
        return await _context.Tickets.AnyAsync(t => t.AssetId == assetId);
    }

    public async Task AddAsync(Asset asset)
    {
        _context.Assets.Add(asset);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(Asset asset)
    {
        await _context.SaveChangesAsync();   // the asset is tracked
    }

    public async Task DeleteAsync(Asset asset)
    {
        _context.Assets.Remove(asset);
        await _context.SaveChangesAsync();
    }
}