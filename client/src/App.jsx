import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polygon, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import api from './services/api';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function ClickAddMarker({ onAdd, adding }) {
  useMapEvents({
    click(e) {
      if (!adding) return;
      onAdd(e.latlng);
    },
  });
  return null;
}

function MapClickHandler({ mode, onAddPoint, onAddMarker }) {
  useMapEvents({
    click(e) {
      if (mode === 'draw') {
        onAddPoint([e.latlng.lat, e.latlng.lng]);
      } else if (mode === 'addObject') {
        onAddMarker(e.latlng);
      }
    },
  });
  return null;
}

export default function App() {
  const [polygons, setPolygons] = useState([]);
  const [objects, setObjects] = useState([]);
  const [mode, setMode] = useState(null);
  const [drawing, setDrawing] = useState([]);
  useEffect(() => { fetchAll(); }, []);
  const isAddingObject = mode === 'addObject';
  const isDrawing = mode === 'draw';

  async function fetchAll() {
    try {
      const [pRes, oRes] = await Promise.all([api.getPolygons(), api.getObjects()]);
      setPolygons((pRes.data || []).map(x => ({...x, geometry: x.geometry})));
      setObjects((oRes.data || []).map(x => ({...x})));
    } catch (err) { console.error(err); }
  }

  function finishPolygon() {
    if (drawing.length < 3) return alert('Need at least 3 points');
    const coords = drawing.map(p => [p[1], p[0]]);
    coords.push(coords[0]);
    const geo = { type: 'Polygon', coordinates: [coords] };
    const payload = { name: 'Polygon', geometry: geo };
    api.savePolygon(payload).then(() => { setMode(null); setDrawing([]); fetchAll(); }).catch(console.error);
  }

  function cancelDraw() { setDrawing([]); setMode(null); }
  function stopDraw() { setMode(null); }

  const [newMarkers, setNewMarkers] = useState([]);
  function handleAddMarker(latlng) {
    const m = { id: Date.now(), name: 'Obj', symbol: 'marker', location: { type: 'Point', coordinates: [latlng.lng, latlng.lat] } };
    setNewMarkers(ns => [...ns, m]);
  }
  function endAddMode() {
    if (mode === 'addObject') setMode(null);
  }
  function toggleAddObject() {
    setMode(m => m === 'addObject' ? null : 'addObject');
  }
  function cancelObjects() {
    setMode(null);
    setNewMarkers([]);
  }
  function saveObjects() {
    if (newMarkers.length === 0) return alert('No new objects to save');
    api.saveObjects(newMarkers.map(n => ({ name: n.name, symbol: n.symbol, location: n.location })))
        .then(() => { setNewMarkers([]); setMode(null); fetchAll(); }).catch(console.error);
  }

  return (
    <div className="app">
      <div className="left">
        <MapContainer center={[32.0853,34.7818]} zoom={13} className="map">
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapClickHandler mode={mode} onAddPoint={(pt)=>setDrawing(d=>[...d, pt])} onAddMarker={handleAddMarker} />
          {polygons.map(p => {
            try {
              const coords = p.geometry.coordinates[0].map(c => [c[1], c[0]]);
              return <Polygon key={p._id || p.id} positions={coords} />;
            } catch (e) { return null; }
          })}
          {objects.map(o => {
            try {
              const [lng, lat] = o.location.coordinates;
              return <Marker key={o._id || o.id} position={[lat, lng]} />;
            } catch (e) { return null; }
          })}
          {newMarkers.map(n => <Marker key={n.id} position={[n.location.coordinates[1], n.location.coordinates[0]]} />)}
        </MapContainer>
      </div>
      <div className="right">
        <div className="panel">
          <h3>Polygon</h3>
          <div>
            <button onClick={()=>{
              endAddMode();
              if (isDrawing) {
                setMode(null);
              } else {
                setMode('draw');
                setDrawing([]);
              }
            }}>{isDrawing ? 'Stop Adding' : 'Add'}</button>
            <button onClick={()=>{ endAddMode(); finishPolygon(); }} disabled={drawing.length<3}>Save</button>
            <button onClick={()=>{
              endAddMode();
              setMode(null);
              setDrawing([]);
              api.deleteAllPolygons().then(fetchAll).catch(console.error);
            }}>Delete</button>
          </div>
          <div style={{marginTop:8}}>
            <strong>Drawing points:</strong> {drawing.length}
            <ol>
              {drawing.map((p,i)=><li key={i}>{p[0].toFixed(6)},{p[1].toFixed(6)}</li>)}
            </ol>
          </div>
        </div>

        <div className="panel">
          <h3>Objects</h3>
          <div>
            <button onClick={toggleAddObject}>{isAddingObject ? 'Stop Adding' : 'Add'}</button>
            <button onClick={saveObjects} disabled={newMarkers.length===0}>Save</button>
            <button onClick={()=>{ setMode(null); setNewMarkers([]); api.deleteAllObjects().then(fetchAll).catch(console.error); }}>Delete</button>
          </div>
          <div style={{marginTop:8}}>
            <strong>New objects:</strong>
            <ul>
              {newMarkers.map(n=> <li key={n.id}>{n.name} — {n.location.coordinates[1].toFixed(6)},{n.location.coordinates[0].toFixed(6)}</li>)}
            </ul>
          </div>
        </div>

        <div className="panel">
          <h3>Map Data</h3>
          <table>
            <thead><tr><th>Object</th><th>Lat</th><th>Lon</th></tr></thead>
            <tbody>
              {objects.map(o=>{
                try{
                  const [lng,lat]=o.location.coordinates;
                  return <tr key={o._id||o.id}><td>{o.name||'obj'}</td><td>{lat.toFixed(6)}</td><td>{lng.toFixed(6)}</td></tr>
                }catch(e){return null}
              })}
              {newMarkers.map(n=> <tr key={n.id}><td>{n.name}</td><td>{n.location.coordinates[1].toFixed(6)}</td><td>{n.location.coordinates[0].toFixed(6)}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div style={{fontSize:12, color:'#666'}}>Mode: {mode || 'idle'}</div>
      </div>
    </div>
  );
}
