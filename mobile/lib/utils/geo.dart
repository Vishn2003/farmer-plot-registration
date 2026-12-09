import 'dart:math' as math;
import 'package:latlong2/latlong.dart';

const double _earthRadiusMeters = 6378137.0;
const double _sqMetersPerAcre = 4046.8564224;

double _toRadians(double deg) => deg * math.pi / 180.0;

LatLng computePolygonCentroid(List<LatLng> points) {
  if (points.isEmpty) {
    return const LatLng(20.5937, 78.9629);
  }
  double sumLat = 0;
  double sumLng = 0;
  for (final p in points) {
    sumLat += p.latitude;
    sumLng += p.longitude;
  }
  return LatLng(
    double.parse((sumLat / points.length).toStringAsFixed(6)),
    double.parse((sumLng / points.length).toStringAsFixed(6)),
  );
}

double computePolygonAreaSqMeters(List<LatLng> points) {
  if (points.length < 3) return 0;

  double total = 0;
  for (int i = 0; i < points.length; i++) {
    final p1 = points[i];
    final p2 = points[(i + 1) % points.length];
    final lat1 = _toRadians(p1.latitude);
    final lat2 = _toRadians(p2.latitude);
    final dLng = _toRadians(p2.longitude - p1.longitude);
    total += dLng * (2 + math.sin(lat1) + math.sin(lat2));
  }
  return (total * _earthRadiusMeters * _earthRadiusMeters / 2.0).abs();
}

double sqMetersToAcres(double sqMeters) {
  return double.parse((sqMeters / _sqMetersPerAcre).toStringAsFixed(3));
}
