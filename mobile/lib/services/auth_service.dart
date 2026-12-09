import '../models/models.dart';
import 'api_client.dart';

class AuthService {
  final _client = ApiClient.instance;

  Future<AppUser> login(String email, String password) async {
    try {
      final res = await _client.dio.post(
        '/auth/login',
        data: {'email': email.trim(), 'password': password},
      );
      final token = res.data['token'] as String;
      await _client.saveToken(token);
      return AppUser.fromJson(res.data['user'] as Map<String, dynamic>);
    } catch (err) {
      throw ApiClient.parseError(err, 'Login failed');
    }
  }

  Future<AppUser?> restoreSession() async {
    final token = await _client.getToken();
    if (token == null || token.isEmpty) return null;
    try {
      final res = await _client.dio.get('/auth/me');
      return AppUser.fromJson(res.data['user'] as Map<String, dynamic>);
    } catch (_) {
      await _client.clearToken();
      return null;
    }
  }

  Future<void> logout() async {
    await _client.clearToken();
  }
}
