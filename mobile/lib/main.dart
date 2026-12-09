import 'package:material_ui/material_ui.dart';
import 'models/models.dart';
import 'screens/admin/admin_dashboard_screen.dart';
import 'screens/login_screen.dart';
import 'screens/officer/officer_dashboard_screen.dart';
import 'services/api_client.dart';
import 'services/auth_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await ApiClient.instance.init();
  runApp(const AgriPlotApp());
}

class AgriPlotApp extends StatefulWidget {
  final bool skipSessionRestore;

  const AgriPlotApp({super.key, this.skipSessionRestore = false});

  @override
  State<AgriPlotApp> createState() => _AgriPlotAppState();
}

class _AgriPlotAppState extends State<AgriPlotApp> {
  final _authService = AuthService();
  AppUser? _user;
  late bool _loading;

  @override
  void initState() {
    super.initState();
    _loading = !widget.skipSessionRestore;
    if (!widget.skipSessionRestore) {
      _restoreSession();
    }
  }

  Future<void> _restoreSession() async {
    final user = await _authService.restoreSession();
    if (!mounted) return;
    setState(() {
      _user = user;
      _loading = false;
    });
  }

  Future<void> _handleLogout() async {
    await _authService.logout();
    if (!mounted) return;
    setState(() => _user = null);
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: const Color(0xFF15803D),
      surface: const Color(0xFFF4F7F5),
    );

    return MaterialApp(
      title: 'AgriPlot Mobile',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: colorScheme,
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFF4F7F5),
        cardTheme: CardThemeData(
          color: Colors.white,
          elevation: 1,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      home: _loading
          ? const Scaffold(
              body: Center(child: CircularProgressIndicator()),
            )
          : _user == null
              ? LoginScreen(
                  onLoggedIn: (u) => setState(() => _user = u),
                )
              : _user!.isAdmin
                  ? AdminDashboardScreen(
                      user: _user!,
                      onLogout: _handleLogout,
                    )
                  : OfficerDashboardScreen(
                      user: _user!,
                      onLogout: _handleLogout,
                    ),
    );
  }
}
