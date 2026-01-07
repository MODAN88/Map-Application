using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;

[ApiController]
[Route("api/[controller]")]
public class PolygonsController : ControllerBase
{
    private readonly MongoService _mongo;
    public PolygonsController(MongoService mongo) => _mongo = mongo;

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var items = await _mongo.Polygons.Find(_ => true).ToListAsync();
        var shaped = items.Select(p => new
        {
            id = p.Id.ToString(),
            name = p.Name,
            geometry = p.Geometry != null ? BsonTypeMapper.MapToDotNetValue(p.Geometry) : null
        });
        return Ok(shaped);
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] PolygonDto polygon)
    {
        if (polygon == null || polygon.Geometry == null) return BadRequest("Invalid polygon");

        var model = new PolygonModel
        {
            Name = polygon.Name,
            Geometry = BsonDocument.Parse(polygon.Geometry.Value.GetRawText())
        };

        await _mongo.Polygons.InsertOneAsync(model);

        var response = new
        {
            id = model.Id.ToString(),
            name = model.Name,
            geometry = model.Geometry != null ? BsonTypeMapper.MapToDotNetValue(model.Geometry) : null
        };

        return CreatedAtAction(nameof(Get), new { id = model.Id.ToString() }, response);
    }

    [HttpDelete]
    public async Task<IActionResult> DeleteAll()
    {
        await _mongo.Polygons.DeleteManyAsync(Builders<PolygonModel>.Filter.Empty);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        if (!ObjectId.TryParse(id, out var oid)) return BadRequest("Invalid id");
        var result = await _mongo.Polygons.DeleteOneAsync(p => p.Id == oid);
        if (result.DeletedCount == 0) return NotFound();
        return NoContent();
    }
}
