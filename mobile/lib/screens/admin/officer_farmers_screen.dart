import 'package:material_ui/material_ui.dart';
import '../../models/models.dart';
import '../../services/admin_service.dart';
import '../../services/api_client.dart';
import '../officer/plot_detail_screen.dart';

class OfficerFarmersScreen extends StatefulWidget {
  final String officerId;

  const OfficerFarmersScreen({super.key, required this.officerId});

  @override
  State<OfficerFarmersScreen> createState() => _OfficerFarmersScreenState();
}

class _OfficerFarmersScreenState extends State<OfficerFarmersScreen> {
  final _adminService = AdminService();

  AppUser? _officer;
  List<FarmerWithPlots> _farmers = [];
  List<OfficerSummary> _otherOfficers = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        _adminService.getOfficerFarmers(widget.officerId),
        _adminService.listOfficers(),
      ]);
      final detail = results[0] as OfficerFarmersResponse;
      final officers = results[1] as List<OfficerSummary>;
      if (!mounted) return;
      setState(() {
        _officer = detail.officer;
        _farmers = detail.farmers;
        _otherOfficers = officers
            .where((o) => o.id != widget.officerId && o.isActive)
            .toList();
      });
    } catch (err) {
      if (!mounted) return;
      setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _reassignFarmer(FarmerWithPlots farmer) async {
    if (_otherOfficers.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('No other active Field Officers available.')),
      );
      return;
    }

    String? selectedId = _otherOfficers.first.id;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text('Reassign ${farmer.name}'),
          content: DropdownButtonFormField<String>(
            initialValue: selectedId,
            decoration: const InputDecoration(
              labelText: 'Target Field Officer',
              border: OutlineInputBorder(),
            ),
            items: _otherOfficers
                .map((o) => DropdownMenuItem(value: o.id, child: Text(o.name)))
                .toList(),
            onChanged: (v) => setDialogState(() => selectedId = v),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Reassign'),
            ),
          ],
        ),
      ),
    );

    if (confirmed != true || selectedId == null) return;

    try {
      final msg = await _adminService.reassignFarmer(
        farmerId: farmer.id,
        targetOfficerId: selectedId!,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      _load();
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
        title: Text(
          _officer != null ? '${_officer!.name} — Farmers' : 'Assigned Farmers',
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : _farmers.isEmpty
                  ? const Center(
                      child: Text('No farmers assigned to this officer yet.'),
                    )
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _farmers.length,
                        itemBuilder: (_, i) {
                          final farmer = _farmers[i];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 14),
                            child: Padding(
                              padding: const EdgeInsets.all(14),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              farmer.name,
                                              style: const TextStyle(
                                                fontSize: 16,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                            Text(
                                              '${farmer.phone} • ${farmer.aadhaarMasked}',
                                              style: TextStyle(
                                                color: Colors.grey.shade700,
                                                fontSize: 13,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      if (_otherOfficers.isNotEmpty)
                                        OutlinedButton.icon(
                                          onPressed: () =>
                                              _reassignFarmer(farmer),
                                          icon: const Icon(
                                            Icons.swap_horiz,
                                            size: 16,
                                          ),
                                          label: const Text('Reassign'),
                                        ),
                                    ],
                                  ),
                                  const SizedBox(height: 10),
                                  Container(
                                    height: 60,
                                    width: 150,
                                    padding: const EdgeInsets.all(4),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(
                                        color: Colors.grey.shade300,
                                      ),
                                    ),
                                    child: Image.network(
                                      ApiClient.instance
                                          .resolveMediaUrl(farmer.signatureUrl),
                                      fit: BoxFit.contain,
                                    ),
                                  ),
                                  const Divider(height: 20),
                                  for (final plot in farmer.plots)
                                    ListTile(
                                      contentPadding: EdgeInsets.zero,
                                      title: Text(
                                        '${plot.plotTitle} (${plot.surveyNo})',
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                      subtitle: Text(
                                        '${plot.areaAcres.toStringAsFixed(3)} acres • ${plot.boundaryCoords.length} corners',
                                      ),
                                      trailing: const Icon(Icons.chevron_right),
                                      onTap: () async {
                                        final changed =
                                            await Navigator.push<bool>(
                                          context,
                                          MaterialPageRoute(
                                            builder: (_) => PlotDetailScreen(
                                              plotId: plot.id,
                                              isAdmin: true,
                                            ),
                                          ),
                                        );
                                        if (changed == true) _load();
                                      },
                                    ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}
