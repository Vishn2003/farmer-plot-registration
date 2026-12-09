import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../config/app_config.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;

  ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient._internal() {
    _dio = Dio(
      BaseOptions(
        baseUrl: '${AppConfig.defaultApiBaseUrl}/api',
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 20),
      ),
    );

    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _storage.read(key: _tokenKey);
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (err, handler) async {
          if (err.response?.statusCode == 401 &&
              !err.requestOptions.path.contains('/auth/login')) {
            await clearToken();
          }
          handler.next(err);
        },
      ),
    );
  }

  static final ApiClient instance = ApiClient._internal();

  static const _tokenKey = 'agriplot_jwt';
  static const _baseUrlKey = 'agriplot_base_url';

  final FlutterSecureStorage _storage = const FlutterSecureStorage();
  late final Dio _dio;
  String _serverRootUrl = AppConfig.defaultApiBaseUrl;

  Dio get dio => _dio;
  String get serverRootUrl => _serverRootUrl;

  Future<void> init() async {
    final savedUrl = await _storage.read(key: _baseUrlKey);
    if (savedUrl != null && savedUrl.trim().isNotEmpty) {
      await setServerRootUrl(savedUrl);
    }
  }

  Future<void> setServerRootUrl(String url) async {
    final clean = url.trim().replaceAll(RegExp(r'/+$'), '');
    if (clean.isEmpty) return;
    _serverRootUrl = clean;
    _dio.options.baseUrl = '$clean/api';
    await _storage.write(key: _baseUrlKey, value: clean);
  }

  String resolveMediaUrl(String relativeOrFull) {
    if (relativeOrFull.startsWith('http://') ||
        relativeOrFull.startsWith('https://')) {
      return relativeOrFull;
    }
    final normalized =
        relativeOrFull.startsWith('/') ? relativeOrFull : '/$relativeOrFull';
    return '$_serverRootUrl$normalized';
  }

  Future<String?> getToken() => _storage.read(key: _tokenKey);

  Future<void> saveToken(String token) =>
      _storage.write(key: _tokenKey, value: token);

  Future<void> clearToken() => _storage.delete(key: _tokenKey);

  static ApiException parseError(Object err, [String fallback = 'Request failed']) {
    if (err is ApiException) return err;
    if (err is DioException) {
      final data = err.response?.data;
      if (data is Map<String, dynamic>) {
        final details = data['details'];
        if (details is List && details.isNotEmpty) {
          final joined = details
              .map((d) => (d as Map)['message']?.toString() ?? '')
              .where((m) => m.isNotEmpty)
              .join(' • ');
          if (joined.isNotEmpty) {
            return ApiException(joined, statusCode: err.response?.statusCode);
          }
        }
        final msg = data['error']?.toString();
        if (msg != null && msg.isNotEmpty) {
          return ApiException(msg, statusCode: err.response?.statusCode);
        }
      }
      if (err.type == DioExceptionType.connectionError ||
          err.type == DioExceptionType.connectionTimeout) {
        return ApiException(
          'Cannot reach server at ${instance.serverRootUrl}. Check server & URL.',
        );
      }
      return ApiException(
        err.message ?? fallback,
        statusCode: err.response?.statusCode,
      );
    }
    return ApiException(err.toString());
  }
}
