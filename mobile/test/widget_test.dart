import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:agriplot_mobile/main.dart';
import 'package:agriplot_mobile/models/models.dart';
import 'package:agriplot_mobile/utils/geo.dart';

void main() {
  test('Polygon centroid and geodesic area calculation', () {
    const polygon = [
      LatLng(17.385, 78.486),
      LatLng(17.386, 78.486),
      LatLng(17.386, 78.487),
      LatLng(17.385, 78.487),
    ];

    final centroid = computePolygonCentroid(polygon);
    expect(centroid.latitude, 17.3855);
    expect(centroid.longitude, 78.4865);

    final sqMeters = computePolygonAreaSqMeters(polygon);
    expect(sqMeters, greaterThan(10000));
    expect(sqMeters, lessThan(15000));

    final acres = sqMetersToAcres(sqMeters);
    expect(acres, greaterThan(2.5));
    expect(acres, lessThan(3.5));
  });

  test('PlotRecord parses backend JSON cleanly', () {
    final plot = PlotRecord.fromJson({
      'id': 'plot-1',
      'plot_title': 'North Paddy Field',
      'survey_no': 'SY-104/2B',
      'latitude': 17.3855,
      'longitude': 78.4865,
      'area_acres': 3.125,
      'boundary_coords': [
        {'lat': 17.385, 'lng': 78.486},
        {'lat': 17.386, 'lng': 78.486},
        {'lat': 17.386, 'lng': 78.487},
      ],
      'plot_photo_url': '/uploads/photos/sample.jpg',
      'farmer': {
        'id': 'farmer-1',
        'name': 'Suresh Reddy',
        'phone': '9876543210',
        'aadhaar_masked': 'XXXX-XXXX-9012',
        'signature_url': '/uploads/signatures/sig.png',
      },
      'field_officer': {
        'id': 'officer-1',
        'name': 'Ramesh Kumar',
        'email': 'officer@farmerplot.local',
      },
    });

    expect(plot.plotTitle, 'North Paddy Field');
    expect(plot.boundaryCoords.length, 3);
    expect(plot.areaAcres, 3.125);
    expect(plot.farmer.aadhaarMasked, 'XXXX-XXXX-9012');
  });

  testWidgets('App renders login screen when unauthenticated', (tester) async {
    await tester.pumpWidget(const AgriPlotApp(skipSessionRestore: true));
    await tester.pumpAndSettle();

    expect(find.text('AgriPlot Mobile'), findsOneWidget);
    expect(find.text('Sign In'), findsOneWidget);
    expect(find.text('Officer Demo'), findsOneWidget);
    expect(find.text('Admin Demo'), findsOneWidget);
  });
}
