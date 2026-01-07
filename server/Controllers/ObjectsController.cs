using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;

[ApiController]
[Route("api/[controller]")]
public class ObjectsController : ControllerBase
{
    private readonly MongoService _mongo;
    public ObjectsController(MongoService mongo) => _mongo = mongo;

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var items = await _mongo.Objects.Find(_ => true).ToListAsync();
        var shaped = items.Select(o => new
        {
            id = o.Id.ToString(),
            name = o.Name,
            symbol = o.Symbol,
            location = o.Location != null ? BsonTypeMapper.MapToDotNetValue(o.Location) : null
        });
        return Ok(shaped);
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] List<MapObjectDto> list)
    {
        if (list == null || list.Count == 0) return BadRequest("No objects provided");

        var models = list.Select(o => new MapObjectModel
        {
            Name = o.Name,
            Symbol = o.Symbol,
            Location = o.Location.HasValue ? BsonDocument.Parse(o.Location.Value.GetRawText()) : null
        }).ToList();

        await _mongo.Objects.InsertManyAsync(models);

        var response = models.Select(o => new
        {
            id = o.Id.ToString(),
            name = o.Name,
            symbol = o.Symbol,
            location = o.Location != null ? BsonTypeMapper.MapToDotNetValue(o.Location) : null
        });

        return Created("/api/objects", response);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        if (!ObjectId.TryParse(id, out var oid)) return BadRequest("Invalid id");
        var result = await _mongo.Objects.DeleteOneAsync(p => p.Id == oid);
        if (result.DeletedCount == 0) return NotFound();
        return NoContent();
    }

    [HttpDelete]
    public async Task<IActionResult> DeleteAll()
    {
        await _mongo.Objects.DeleteManyAsync(Builders<MapObjectModel>.Filter.Empty);
        return NoContent();
    }
}
