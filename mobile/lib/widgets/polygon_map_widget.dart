import 'package:material_ui/material_ui.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';
import '../utils/geo.dart';

class PolygonMapWidget extends StatefulWidget {
  final List<LatLng> boundaryCoords;
  final ValueChanged<List<LatLng>>? onChanged;
  final bool editable;

  const PolygonMapWidget({
    super.key,
    required this.boundaryCoords,
    this.onChanged,
    this.editable = false,
  });

  @override
  State<PolygonMapWidget> createState() => _PolygonMapWidgetState();
}

class _PolygonMapWidgetState extends State<PolygonMapWidget> {
  static const _defaultCenter = LatLng(20.5937, 78.9629);
  final MapController _mapController = MapController();

  bool _satellite = true;
  bool _locating = false;
  String? _geoError;
  LatLng? _gpsPosition;

  Future<void> _fetchGps({required bool addCorner}) async {
    setState(() {
      _locating = true;
      _geoError = null;
    });

    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        throw Exception('Please enable device Location / GPS services.');
      }

      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        throw Exception('Location permission denied.');
      }

      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 12),
        ),
      );

      final latLng = LatLng(
        double.parse(pos.latitude.toStringAsFixed(6)),
        double.parse(pos.longitude.toStringAsFixed(6)),
      );

      if (!mounted) return;
      setState(() {
        _gpsPosition = latLng;
      });
      _mapController.move(latLng, 17);

      if (addCorner && widget.onChanged != null) {
        widget.onChanged!([...widget.boundaryCoords, latLng]);
      }
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _geoError = err.toString().replaceFirst('Exception: ', '');
      });
    } finally {
      if (mounted) {
        setState(() => _locating = false);
      }
    }
  }

  Future<void> _openInGoogleMaps(LatLng center) async {
    final uri = Uri.parse(
      'https://www.google.com/maps?q=${center.latitude},${center.longitude}',
    );
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    final points = widget.boundaryCoords;
    final centroid =
        points.isNotEmpty ? computePolygonCentroid(points) : _defaultCenter;
    final areaSqM = computePolygonAreaSqMeters(points);
    final areaAcres = sqMetersToAcres(areaSqM);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            OutlinedButton.icon(
              onPressed: () => setState(() => _satellite = !_satellite),
              icon: const Icon(Icons.layers, size: 16),
              label: Text(_satellite ? 'Street' : 'Satellite'),
            ),
            if (widget.editable) ...[
              OutlinedButton.icon(
                onPressed: _locating ? null : () => _fetchGps(addCorner: false),
                icon: const Icon(Icons.my_location, size: 16),
                label: Text(_locating ? 'Locating...' : 'Locate Me'),
              ),
              FilledButton.icon(
                onPressed: _locating ? null : () => _fetchGps(addCorner: true),
                icon: const Icon(Icons.add_location_alt, size: 16),
                label: const Text('Add GPS Corner'),
              ),
              OutlinedButton.icon(
                onPressed: points.isEmpty || widget.onChanged == null
                    ? null
                    : () => widget.onChanged!(
                          points.sublist(0, points.length - 1),
                        ),
                icon: const Icon(Icons.undo, size: 16),
                label: const Text('Undo'),
              ),
              OutlinedButton.icon(
                onPressed: points.isEmpty || widget.onChanged == null
                    ? null
                    : () => widget.onChanged!(const []),
                style: OutlinedButton.styleFrom(foregroundColor: Colors.red),
                icon: const Icon(Icons.delete_outline, size: 16),
                label: const Text('Clear'),
              ),
            ] else if (points.isNotEmpty) ...[
              OutlinedButton.icon(
                onPressed: () => _openInGoogleMaps(centroid),
                icon: const Icon(Icons.open_in_new, size: 16),
                label: const Text('Open in Google Maps'),
              ),
            ],
          ],
        ),
        if (_geoError != null) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: Colors.red.shade50,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.red.shade200),
            ),
            child: Text(
              _geoError!,
              style: TextStyle(color: Colors.red.shade800, fontSize: 13),
            ),
          ),
        ],
        const SizedBox(height: 10),
        ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: SizedBox(
            height: 320,
            child: FlutterMap(
              mapController: _mapController,
              options: MapOptions(
                initialCenter: centroid,
                initialZoom: points.isNotEmpty ? 16 : 5,
                initialCameraFit: points.length >= 2
                    ? CameraFit.bounds(
                        bounds: LatLngBounds.fromPoints(points),
                        padding: const EdgeInsets.all(36),
                        maxZoom: 17,
                      )
                    : null,
                onTap: widget.editable && widget.onChanged != null
                    ? (_, latLng) {
                        final rounded = LatLng(
                          double.parse(latLng.latitude.toStringAsFixed(6)),
                          double.parse(latLng.longitude.toStringAsFixed(6)),
                        );
                        widget.onChanged!([...points, rounded]);
                      }
                    : null,
              ),
              children: [
                TileLayer(
                  urlTemplate: _satellite
                      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
                      : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.agriplot.agriplot_mobile',
                ),
                if (points.length >= 3)
                  PolygonLayer(
                    polygons: [
                      Polygon(
                        points: points,
                        color: const Color(0x4722C55E),
                        borderColor: const Color(0xFF15803D),
                        borderStrokeWidth: 3,
                      ),
                    ],
                  )
                else if (points.length == 2)
                  PolylineLayer(
                    polylines: [
                      Polyline(
                        points: points,
                        color: const Color(0xFF15803D),
                        strokeWidth: 3,
                      ),
                    ],
                  ),
                MarkerLayer(
                  markers: [
                    if (_gpsPosition != null)
                      Marker(
                        point: _gpsPosition!,
                        width: 22,
                        height: 22,
                        child: Container(
                          decoration: BoxDecoration(
                            color: Colors.blue.shade600,
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 3),
                            boxShadow: const [
                              BoxShadow(
                                color: Color(0x552563EB),
                                blurRadius: 8,
                                spreadRadius: 3,
                              ),
                            ],
                          ),
                        ),
                      ),
                    if (widget.editable)
                      for (int i = 0; i < points.length; i++)
                        Marker(
                          point: points[i],
                          width: 26,
                          height: 26,
                          child: Container(
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: const Color(0xFF15803D),
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 2),
                            ),
                            child: Text(
                              '${i + 1}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 11,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Corners: ${points.length}'
              '${widget.editable && points.length < 3 ? ' (need ${3 - points.length} more)' : ''}',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: widget.editable && points.length < 3
                    ? Colors.amber.shade800
                    : Colors.grey.shade700,
              ),
            ),
            Text(
              points.length >= 3
                  ? '${areaAcres.toStringAsFixed(3)} acres (${areaSqM.round()} m²)'
                  : 'Draw 3+ corners',
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF15803D),
              ),
            ),
          ],
        ),
      ],
    );
  }
}
