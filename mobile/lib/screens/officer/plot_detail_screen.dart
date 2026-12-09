import 'package:material_ui/material_ui.dart';
import '../../models/models.dart';
import '../../services/api_client.dart';
import '../../services/plot_api_service.dart';
import '../../widgets/polygon_map_widget.dart';
import 'plot_form_screen.dart';

class PlotDetailScreen extends StatefulWidget {
  final String plotId;
  final bool isAdmin;

  const PlotDetailScreen({
    super.key,
    required this.plotId,
    this.isAdmin = false,
  });

  @override
  State<PlotDetailScreen> createState() => _PlotDetailScreenState();
}

class _PlotDetailScreenState extends State<PlotDetailScreen> {
  final _plotApi = PlotApiService();
  PlotRecord? _plot;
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
      final plot = await _plotApi.getPlotDetail(
        widget.plotId,
        isAdmin: widget.isAdmin,
      );
      if (!mounted) return;
      setState(() => _plot = plot);
    } catch (err) {
      if (!mounted) return;
      setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _delete() async {
    final plot = _plot;
    if (plot == null) return;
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
      await _plotApi.deletePlot(plot.id, isAdmin: widget.isAdmin);
      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(err.toString())),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final plot = _plot;

    return Scaffold(
      appBar: AppBar(
        title: Text(plot?.plotTitle ?? 'Plot Land Details'),
        actions: [
          if (plot != null) ...[
            IconButton(
              icon: const Icon(Icons.edit_outlined),
              onPressed: () async {
                final updated = await Navigator.push<bool>(
                  context,
                  MaterialPageRoute(
                    builder: (_) => PlotFormScreen(
                      existingPlot: plot,
                      isAdmin: widget.isAdmin,
                    ),
                  ),
                );
                if (updated == true) _load();
              },
            ),
            IconButton(
              icon: const Icon(Icons.delete_outline),
              onPressed: _delete,
            ),
          ],
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null || plot == null
              ? Center(child: Text(_error ?? 'Plot not found'))
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Plot Boundary on Map',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 10),
                            PolygonMapWidget(
                              boundaryCoords: plot.boundaryCoords,
                              editable: false,
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Farmer & Land Details',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const Divider(),
                            _InfoRow('Plot Title', plot.plotTitle),
                            _InfoRow('Survey No.', plot.surveyNo),
                            _InfoRow(
                              'Area',
                              '${plot.areaAcres.toStringAsFixed(3)} acres (${plot.boundaryCoords.length} corners)',
                            ),
                            _InfoRow('Farmer Name', plot.farmer.name),
                            _InfoRow('Phone', plot.farmer.phone),
                            _InfoRow('Aadhaar', plot.farmer.aadhaarMasked),
                            _InfoRow(
                              'Field Officer',
                              '${plot.fieldOfficer.name} (${plot.fieldOfficer.email})',
                            ),
                            const SizedBox(height: 10),
                            const Text(
                              'Digital Signature',
                              style: TextStyle(fontWeight: FontWeight.w600),
                            ),
                            const SizedBox(height: 6),
                            Container(
                              height: 95,
                              width: double.infinity,
                              padding: const EdgeInsets.all(6),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: Colors.grey.shade300),
                              ),
                              child: Image.network(
                                ApiClient.instance
                                    .resolveMediaUrl(plot.farmer.signatureUrl),
                                fit: BoxFit.contain,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Plot Photo',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 10),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(10),
                              child: Image.network(
                                ApiClient.instance
                                    .resolveMediaUrl(plot.plotPhotoUrl),
                                height: 220,
                                width: double.infinity,
                                fit: BoxFit.cover,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;

  const _InfoRow(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 115,
            child: Text(
              label,
              style: TextStyle(
                color: Colors.grey.shade700,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }
}
