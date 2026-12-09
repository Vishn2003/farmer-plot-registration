import '../models/models.dart';
import 'api_client.dart';

class OfficerFarmersResponse {
  final AppUser officer;
  final List<FarmerWithPlots> farmers;

  const OfficerFarmersResponse({required this.officer, required this.farmers});
}

class AdminService {
  final _client = ApiClient.instance;

  Future<List<OfficerSummary>> listOfficers() async {
    try {
      final res = await _client.dio.get('/admin/officers');
      final raw = (res.data['officers'] as List<dynamic>?) ?? [];
      return raw
          .map((e) => OfficerSummary.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to load field officers');
    }
  }

  Future<void> createOfficer({
    required String name,
    required String email,
    required String phone,
    required String password,
  }) async {
    try {
      await _client.dio.post(
        '/admin/officers',
        data: {
          'name': name.trim(),
          'email': email.trim(),
          'phone': phone.trim(),
          'password': password,
        },
      );
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to create field officer');
    }
  }

  Future<void> updateOfficer({
    required String id,
    String? name,
    String? email,
    String? phone,
    String? password,
    bool? isActive,
  }) async {
    try {
      final body = <String, dynamic>{};
      if (name != null) body['name'] = name.trim();
      if (email != null) body['email'] = email.trim();
      if (phone != null) body['phone'] = phone.trim();
      if (password != null && password.isNotEmpty) body['password'] = password;
      if (isActive != null) body['is_active'] = isActive;

      await _client.dio.put('/admin/officers/$id', data: body);
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to update field officer');
    }
  }

  Future<void> deleteOfficer(String id) async {
    try {
      await _client.dio.delete('/admin/officers/$id');
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to delete field officer');
    }
  }

  Future<OfficerFarmersResponse> getOfficerFarmers(String officerId) async {
    try {
      final res = await _client.dio.get('/admin/officers/$officerId/farmers');
      final officer =
          AppUser.fromJson(res.data['officer'] as Map<String, dynamic>);
      final rawFarmers = (res.data['farmers'] as List<dynamic>?) ?? [];
      final farmers = rawFarmers
          .map((e) => FarmerWithPlots.fromJson(e as Map<String, dynamic>))
          .toList();
      return OfficerFarmersResponse(officer: officer, farmers: farmers);
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to load assigned farmers');
    }
  }

  Future<String> reassignFarmer({
    required String farmerId,
    required String targetOfficerId,
  }) async {
    try {
      final res = await _client.dio.patch(
        '/admin/farmers/$farmerId/reassign',
        data: {'field_officer_id': targetOfficerId},
      );
      return res.data['message']?.toString() ?? 'Farmer reassigned';
    } catch (err) {
      throw ApiClient.parseError(err, 'Failed to reassign farmer');
    }
  }
}
