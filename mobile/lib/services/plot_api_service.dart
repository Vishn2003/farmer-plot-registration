import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:latlong2/latlong.dart';
import '../models/models.dart';
import 'api_client.dart';

Future<FormData> buildPlotFormData({
  String? farmerName,
  String? phone,
  String? aadhaar,
  required String plotTitle,
  required String surveyNo,
  required List<LatLng> boundaryCoords,
  String? plotPhotoPath,
  Uint8List? signatureBytes,
}) async {
  final coordsJson = jsonEncode(
    boundaryCoords
        .map((p) => {
              'lat': double.parse(p.latitude.toStringAsFixed(6)),
              'lng': double.parse(p.longitude.toStringAsFixed(6)),
            })
        .toList(),
  );

  final map = <String, dynamic>{
    'plot_title': plotTitle.trim(),
    'survey_no': surveyNo.trim(),
    'boundary_coords': coordsJson,
  };

  if (farmerName != null && farmerName.trim().isNotEmpty) {
    map['farmer_name'] = farmerName.trim();
  }
  if (phone != null && phone.trim().isNotEmpty) {
    map['phone'] = phone.trim();
  }
  if (aadhaar != null && aadhaar.trim().isNotEmpty) {
    map['aadhaar'] = aadhaar.trim();
  }

  if (plotPhotoPath != null && plotPhotoPath.isNotEmpty) {
    final lower = plotPhotoPath.toLowerCase();
    final subtype = lower.endsWith('.png')
        ? 'png'
        : lower.endsWith('.webp')
            ? 'webp'
            : 'jpeg';
    map['plot_photo'] = await MultipartFile.fromFile(
      plotPhotoPath,
      filename: 'plot_photo.$subtype',
      contentType: DioMediaType('image', subtype),
    );
  }

  if (signatureBytes != null && signatureBytes.isNotEmpty) {
    map['signature'] = MultipartFile.fromBytes(
      signatureBytes,
      filename: 'signature.png',
      contentType: DioMediaType('image', 'png'),
    );
  }

  return FormData.fromMap(map);
}

class PlotApiService {
  final _client = ApiClient.instance;

  String _prefix(bool isAdmin) => isAdmin ? '/admin/plots' : '/officer/plots';

  Future<List<PlotRecord>> listPlots({
    bool isAdmin = false,
    String search = '',
    String? officerId,
  }) async {
    try {
      final params = <String, dynamic>{};
      if (search.trim().isNotEmpty) params['search'] = search.trim();
      if (isAdmin && officerId != null && officerId.isNotEmpty) {
        params['officer_id'] = officerId;
      }
      final res = await _client.dio.get(_prefix(isAdmin), queryParameters: params);
      final raw = (res.data['plots'] as List<dynamic>?) ?? [];
      return raw
          .map((e) => PlotRecord.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to load plots');
    }
  }

  Future<PlotRecord> getPlotDetail(String plotId, {bool isAdmin = false}) async {
    try {
      final res = await _client.dio.get('${_prefix(isAdmin)}/$plotId');
      return PlotRecord.fromJson(res.data['plot'] as Map<String, dynamic>);
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to load plot details');
    }
  }

  Future<List<OfficerFarmerOption>> listMyFarmers({String search = ''}) async {
    try {
      final params = <String, dynamic>{};
      if (search.trim().isNotEmpty) params['search'] = search.trim();
      final res = await _client.dio.get('/officer/farmers', queryParameters: params);
      final raw = (res.data['farmers'] as List<dynamic>?) ?? [];
      return raw
          .map((e) => OfficerFarmerOption.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to load registered farmers');
    }
  }

  Future<PlotRecord> addPlotToExistingFarmer({
    required String farmerId,
    required String plotTitle,
    required String surveyNo,
    required List<LatLng> boundaryCoords,
    required String plotPhotoPath,
  }) async {
    try {
      final formData = await buildPlotFormData(
        plotTitle: plotTitle,
        surveyNo: surveyNo,
        boundaryCoords: boundaryCoords,
        plotPhotoPath: plotPhotoPath,
      );
      final res = await _client.dio.post(
        '/officer/farmers/$farmerId/plots',
        data: formData,
      );
      return PlotRecord.fromJson(res.data['plot'] as Map<String, dynamic>);
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to add plot to farmer');
    }
  }

  Future<PlotRecord> createRegistration({
    required String farmerName,
    required String phone,
    required String aadhaar,
    required String plotTitle,
    required String surveyNo,
    required List<LatLng> boundaryCoords,
    required String plotPhotoPath,
    required Uint8List signatureBytes,
  }) async {
    try {
      final formData = await buildPlotFormData(
        farmerName: farmerName,
        phone: phone,
        aadhaar: aadhaar,
        plotTitle: plotTitle,
        surveyNo: surveyNo,
        boundaryCoords: boundaryCoords,
        plotPhotoPath: plotPhotoPath,
        signatureBytes: signatureBytes,
      );
      final res = await _client.dio.post('/officer/registrations', data: formData);
      return PlotRecord.fromJson(res.data['plot'] as Map<String, dynamic>);
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to register farmer plot');
    }
  }

  Future<PlotRecord> updatePlot({
    required String plotId,
    bool isAdmin = false,
    required String farmerName,
    required String phone,
    String? aadhaar,
    required String plotTitle,
    required String surveyNo,
    required List<LatLng> boundaryCoords,
    String? plotPhotoPath,
    Uint8List? signatureBytes,
  }) async {
    try {
      final formData = await buildPlotFormData(
        farmerName: farmerName,
        phone: phone,
        aadhaar: aadhaar,
        plotTitle: plotTitle,
        surveyNo: surveyNo,
        boundaryCoords: boundaryCoords,
        plotPhotoPath: plotPhotoPath,
        signatureBytes: signatureBytes,
      );
      final res = await _client.dio.put('${_prefix(isAdmin)}/$plotId', data: formData);
      return PlotRecord.fromJson(res.data['plot'] as Map<String, dynamic>);
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to update plot');
    }
  }

  Future<void> deletePlot(String plotId, {bool isAdmin = false}) async {
    try {
      await _client.dio.delete('${_prefix(isAdmin)}/$plotId');
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to delete plot');
    }
  }
}
