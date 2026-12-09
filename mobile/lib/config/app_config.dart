import 'package:flutter/foundation.dart';

class AppConfig {
  /// Default backend URL:
  /// - Android Emulator uses 10.0.2.2 to reach host localhost:5000
  /// - Web / Desktop / iOS Simulator uses localhost:5000
  static String get defaultApiBaseUrl {
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://192.168.50.233:5000';
    }
    return 'http://localhost:5000';
  }
}
