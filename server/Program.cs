using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Driver;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration["MongoDbSettings:ConnectionString"] = builder.Configuration["ConnectionStrings:MongoDb"] ?? "mongodb://localhost:27017";
builder.Configuration["MongoDbSettings:DatabaseName"] = "mapdb";
builder.Configuration["MongoDbSettings:PolygonsCollection"] = "polygons";
builder.Configuration["MongoDbSettings:ObjectsCollection"] = "objects";

builder.Services.Configure<MongoDbSettings>(builder.Configuration.GetSection("MongoDbSettings"));
builder.Services.AddSingleton<MongoService>();
builder.Services.AddControllers();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy.AllowAnyHeader().AllowAnyMethod().AllowAnyOrigin()));

var app = builder.Build();
app.UseCors();
app.MapControllers();
app.MapGet("/", () => Results.Redirect("/api/polygons"));
app.Run();

public class MongoDbSettings
{
    public string ConnectionString { get; set; } = null!;
    public string DatabaseName { get; set; } = null!;
    public string PolygonsCollection { get; set; } = null!;
    public string ObjectsCollection { get; set; } = null!;
}

public class PolygonModel
{
    [BsonId]
    public ObjectId Id { get; set; }
    public string? Name { get; set; }
    public BsonDocument? Geometry { get; set; }
}

public class MapObjectModel
{
    [BsonId]
    public ObjectId Id { get; set; }
    public string? Name { get; set; }
    public string? Symbol { get; set; }
    public BsonDocument? Location { get; set; }
}

// DTOs for inbound requests (avoid driver-specific GeoJson binding issues)
public class PolygonDto
{
    public string? Name { get; set; }
    public JsonElement? Geometry { get; set; }
}

public class MapObjectDto
{
    public string? Name { get; set; }
    public string? Symbol { get; set; }
    public JsonElement? Location { get; set; }
}

public class MongoService
{
    private readonly IMongoDatabase _db;
    public IMongoCollection<PolygonModel> Polygons { get; }
    public IMongoCollection<MapObjectModel> Objects { get; }
    public MongoService(IOptions<MongoDbSettings> opts)
    {
        var client = new MongoClient(opts.Value.ConnectionString);
        _db = client.GetDatabase(opts.Value.DatabaseName);
        Polygons = _db.GetCollection<PolygonModel>(opts.Value.PolygonsCollection);
        Objects = _db.GetCollection<MapObjectModel>(opts.Value.ObjectsCollection);
    }
}
