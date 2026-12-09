import 'package:material_ui/material_ui.dart';
import '../../models/models.dart';
import '../../services/admin_service.dart';
import '../../services/plot_api_service.dart';
import '../officer/plot_detail_screen.dart';
import '../officer/plot_form_screen.dart';
import 'officer_farmers_screen.dart';

class AdminDashboardScreen extends StatefulWidget {
  final AppUser user;
  final VoidCallback onLogout;

  const AdminDashboardScreen({
    super.key,
    required this.user,
    required this.onLogout,
  });

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen>
    with SingleTickerProviderStateMixin {
  final _adminService = AdminService();
  final _plotApi = PlotApiService();
  final _searchCtrl = TextEditingController();

  late final TabController _tabController;
  List<OfficerSummary> _officers = [];
  List<PlotRecord> _plots = [];
  String _selectedOfficerId = '';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _loadData();
  }

  @override
  void dispose() {
    _tabController.dispose();
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        _adminService.listOfficers(),
        _plotApi.listPlots(
          isAdmin: true,
          search: _searchCtrl.text,
          officerId: _selectedOfficerId.isEmpty ? null : _selectedOfficerId,
        ),
      ]);
      if (!mounted) return;
      setState(() {
        _officers = results[0] as List<OfficerSummary>;
        _plots = results[1] as List<PlotRecord>;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _showOfficerDialog({OfficerSummary? existing}) async {
    final formKey = GlobalKey<FormState>();
    final nameCtrl = TextEditingController(text: existing?.name ?? '');
    final emailCtrl = TextEditingController(text: existing?.email ?? '');
    final phoneCtrl = TextEditingController(text: existing?.phone ?? '');
    final passwordCtrl = TextEditingController();

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(existing == null ? 'Add Field Officer' : 'Edit Field Officer'),
        content: SingleChildScrollView(
          child: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextFormField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Full Name'),
                  validator: (v) =>
                      (v == null || v.trim().length < 2) ? 'Required' : null,
                ),
                TextFormField(
                  controller: emailCtrl,
                  decoration: const InputDecoration(labelText: 'Email'),
                  keyboardType: TextInputType.emailAddress,
                  validator: (v) =>
                      (v == null || !v.contains('@')) ? 'Valid email' : null,
                ),
                TextFormField(
                  controller: phoneCtrl,
                  decoration: const InputDecoration(labelText: 'Phone (10 digits)'),
                  keyboardType: TextInputType.phone,
                  maxLength: 10,
                  validator: (v) =>
                      !RegExp(r'^[6-9]\d{9}$').hasMatch(v?.trim() ?? '')
                          ? '10-digit mobile'
                          : null,
                ),
                TextFormField(
                  controller: passwordCtrl,
                  decoration: InputDecoration(
                    labelText: existing == null
                        ? 'Password'
                        : 'New Password (optional)',
                  ),
                  obscureText: true,
                  validator: (v) {
                    if (existing != null && (v == null || v.isEmpty)) {
                      return null;
                    }
                    return (v == null || v.length < 6) ? 'Min 6 chars' : null;
                  },
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () async {
              if (!formKey.currentState!.validate()) return;
              try {
                if (existing == null) {
                  await _adminService.createOfficer(
                    name: nameCtrl.text,
                    email: emailCtrl.text,
                    phone: phoneCtrl.text,
                    password: passwordCtrl.text,
                  );
                } else {
                  await _adminService.updateOfficer(
                    id: existing.id,
                    name: nameCtrl.text,
                    email: emailCtrl.text,
                    phone: phoneCtrl.text,
                    password: passwordCtrl.text,
                  );
                }
                if (ctx.mounted) Navigator.pop(ctx, true);
              } catch (err) {
                if (!ctx.mounted) return;
                ScaffoldMessenger.of(ctx).showSnackBar(
                  SnackBar(content: Text(err.toString())),
                );
              }
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );

    nameCtrl.dispose();
    emailCtrl.dispose();
    phoneCtrl.dispose();
    passwordCtrl.dispose();

    if (saved == true) _loadData();
  }

  Future<void> _toggleActive(OfficerSummary officer) async {
    try {
      await _adminService.updateOfficer(
        id: officer.id,
        isActive: !officer.isActive,
      );
      _loadData();
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(err.toString())),
      );
    }
  }

  Future<void> _deleteOfficer(OfficerSummary officer) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Field Officer'),
        content: Text('Delete "${officer.name}"?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: FilledButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok != true) return;

    try {
      await _adminService.deleteOfficer(officer.id);
      _loadData();
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(err.toString())),
      );
    }
  }

  Future<void> _deletePlot(PlotRecord plot) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Plot'),
        content: Text('Delete "${plot.plotTitle}" (${plot.surveyNo})?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: FilledButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok != true) return;

    try {
      await _plotApi.deletePlot(plot.id, isAdmin: true);
      _loadData();
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(err.toString())),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Admin Console'),
            Text(
              widget.user.name,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.normal),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _loadData,
            icon: const Icon(Icons.refresh),
          ),
          IconButton(
            onPressed: widget.onLogout,
            icon: const Icon(Icons.logout),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          tabs: [
            Tab(text: 'Field Officers (${_officers.length})'),
            Tab(text: 'All Plots (${_plots.length})'),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showOfficerDialog(),
        icon: const Icon(Icons.person_add_alt_1),
        label: const Text('Add Officer'),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : TabBarView(
                  controller: _tabController,
                  children: [
                    RefreshIndicator(
                      onRefresh: _loadData,
                      child: ListView.builder(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 90),
                        itemCount: _officers.length,
                        itemBuilder: (_, i) {
                          final o = _officers[i];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 12),
                            child: Padding(
                              padding: const EdgeInsets.all(14),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          o.name,
                                          style: const TextStyle(
                                            fontSize: 16,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ),
                                      Chip(
                                        label: Text(
                                          o.isActive ? 'Active' : 'Inactive',
                                        ),
                                        backgroundColor: o.isActive
                                            ? Colors.green.shade50
                                            : Colors.red.shade50,
                                        visualDensity: VisualDensity.compact,
                                      ),
                                    ],
                                  ),
                                  Text('${o.email} • ${o.phone ?? '—'}'),
                                  const SizedBox(height: 4),
                                  Text(
                                    'Farmers: ${o.farmerCount} • Plots: ${o.plotCount}',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                      color: Color(0xFF15803D),
                                    ),
                                  ),
                                  const SizedBox(height: 10),
                                  Wrap(
                                    spacing: 8,
                                    runSpacing: 8,
                                    children: [
                                      FilledButton.icon(
                                        onPressed: () async {
                                          await Navigator.push(
                                            context,
                                            MaterialPageRoute(
                                              builder: (_) =>
                                                  OfficerFarmersScreen(
                                                officerId: o.id,
                                              ),
                                            ),
                                          );
                                          _loadData();
                                        },
                                        icon: const Icon(Icons.group, size: 16),
                                        label: const Text('Assigned Farmers'),
                                      ),
                                      OutlinedButton.icon(
                                        onPressed: () =>
                                            _showOfficerDialog(existing: o),
                                        icon: const Icon(Icons.edit, size: 16),
                                        label: const Text('Edit'),
                                      ),
                                      OutlinedButton(
                                        onPressed: () => _toggleActive(o),
                                        child: Text(
                                          o.isActive ? 'Deactivate' : 'Activate',
                                        ),
                                      ),
                                      OutlinedButton(
                                        onPressed: () => _deleteOfficer(o),
                                        style: OutlinedButton.styleFrom(
                                          foregroundColor: Colors.red,
                                        ),
                                        child: const Text('Delete'),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    RefreshIndicator(
                      onRefresh: _loadData,
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 90),
                        children: [
                          TextField(
                            controller: _searchCtrl,
                            decoration: InputDecoration(
                              hintText: 'Search plot, survey no, farmer...',
                              prefixIcon: const Icon(Icons.search),
                              suffixIcon: IconButton(
                                icon: const Icon(Icons.arrow_forward),
                                onPressed: _loadData,
                              ),
                              border: const OutlineInputBorder(),
                            ),
                            onSubmitted: (_) => _loadData(),
                          ),
                          const SizedBox(height: 10),
                          DropdownButtonFormField<String>(
                            initialValue: _selectedOfficerId,
                            decoration: const InputDecoration(
                              labelText: 'Filter by Field Officer',
                              border: OutlineInputBorder(),
                            ),
                            items: [
                              const DropdownMenuItem(
                                value: '',
                                child: Text('All Field Officers'),
                              ),
                              for (final o in _officers)
                                DropdownMenuItem(
                                  value: o.id,
                                  child: Text(o.name),
                                ),
                            ],
                            onChanged: (val) {
                              setState(() => _selectedOfficerId = val ?? '');
                              _loadData();
                            },
                          ),
                          const SizedBox(height: 14),
                          for (final plot in _plots)
                            Card(
                              margin: const EdgeInsets.only(bottom: 12),
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            plot.plotTitle,
                                            style: const TextStyle(
                                              fontWeight: FontWeight.bold,
                                            ),
                                          ),
                                        ),
                                        Chip(
                                          label: Text(plot.surveyNo),
                                          visualDensity: VisualDensity.compact,
                                        ),
                                      ],
                                    ),
                                    Text(
                                      'Farmer: ${plot.farmer.name} • Officer: ${plot.fieldOfficer.name}',
                                    ),
                                    Text(
                                      'Area: ${plot.areaAcres.toStringAsFixed(3)} acres (${plot.boundaryCoords.length} corners)',
                                      style: const TextStyle(
                                        color: Color(0xFF15803D),
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    Wrap(
                                      spacing: 8,
                                      children: [
                                        OutlinedButton.icon(
                                          onPressed: () async {
                                            final changed =
                                                await Navigator.push<bool>(
                                              context,
                                              MaterialPageRoute(
                                                builder: (_) =>
                                                    PlotDetailScreen(
                                                  plotId: plot.id,
                                                  isAdmin: true,
                                                ),
                                              ),
                                            );
                                            if (changed == true) _loadData();
                                          },
                                          icon: const Icon(
                                            Icons.map_outlined,
                                            size: 16,
                                          ),
                                          label: const Text('View Land'),
                                        ),
                                        OutlinedButton.icon(
                                          onPressed: () async {
                                            final changed =
                                                await Navigator.push<bool>(
                                              context,
                                              MaterialPageRoute(
                                                builder: (_) => PlotFormScreen(
                                                  existingPlot: plot,
                                                  isAdmin: true,
                                                ),
                                              ),
                                            );
                                            if (changed == true) _loadData();
                                          },
                                          icon: const Icon(
                                            Icons.edit_outlined,
                                            size: 16,
                                          ),
                                          label: const Text('Edit'),
                                        ),
                                        OutlinedButton.icon(
                                          onPressed: () => _deletePlot(plot),
                                          style: OutlinedButton.styleFrom(
                                            foregroundColor: Colors.red,
                                          ),
                                          icon: const Icon(
                                            Icons.delete_outline,
                                            size: 16,
                                          ),
                                          label: const Text('Delete'),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
    );
  }
}
