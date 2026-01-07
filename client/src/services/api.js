import axios from 'axios';
const base = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const api = axios.create({ baseURL: base });
export default {
  getPolygons: () => api.get('/polygons'),
  savePolygon: (data) => api.post('/polygons', data),
  deletePolygon: (id) => api.delete(`/polygons/${id}`),
  deleteAllPolygons: () => api.delete('/polygons'),
  getObjects: () => api.get('/objects'),
  saveObjects: (list) => api.post('/objects', list),
  deleteObject: (id) => api.delete(`/objects/${id}`),
  deleteAllObjects: () => api.delete('/objects'),
};
