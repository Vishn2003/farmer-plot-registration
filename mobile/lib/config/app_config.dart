import 'package:flutter/foundation.dart';

class AppConfig {
  static const String _envBaseUrl = String.fromEnvironment('API_BASE_URL');

  /// Default backend URL:
  /// - Uses --dart-define=API_BASE_URL=... if provided at build time
  /// - Otherwise connects to the live Render production API
  static String get defaultApiBaseUrl {
    if (_envBaseUrl.isNotEmpty) {
      return _envBaseUrl;
    }
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'https://agriplot-api.onrender.com';
    }
    return 'https://agriplot-api.onrender.com';
  }
}
