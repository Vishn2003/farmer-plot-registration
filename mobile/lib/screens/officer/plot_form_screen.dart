import 'dart:io';
import 'dart:typed_data';
import 'package:material_ui/material_ui.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';
import '../../models/models.dart';
import '../../services/api_client.dart';
import '../../services/plot_api_service.dart';
import '../../widgets/polygon_map_widget.dart';
import '../../widgets/signature_pad_widget.dart';

class PlotFormScreen extends StatefulWidget {
  final PlotRecord? existingPlot;
  final String? preselectedFarmerId;
  final bool isAdmin;

  const PlotFormScreen({
    super.key,
    this.existingPlot,
    this.preselectedFarmerId,
    this.isAdmin = false,
  });

  @override
  State<PlotFormScreen> createState() => _PlotFormScreenState();
}

class _PlotFormScreenState extends State<PlotFormScreen> {
  final _formKey = GlobalKey<FormState>();
  final _scrollController = ScrollController();
  final _plotApi = PlotApiService();
  final _picker = ImagePicker();

  late final TextEditingController _farmerNameCtrl;
  late final TextEditingController _phoneCtrl;
  final _aadhaarCtrl = TextEditingController();
  late final TextEditingController _plotTitleCtrl;
  late final TextEditingController _surveyNoCtrl;
  final _farmerSearchCtrl = TextEditingController();

  bool _useExistingFarmer = false;
  List<OfficerFarmerOption> _existingFarmers = [];
  String? _selectedFarmerId;
  bool _loadingFarmers = false;

  List<LatLng> _boundaryCoords = [];
  String? _pickedPhotoPath;
  Uint8List? _signatureBytes;
  bool _saving = false;
  bool _savedAnyPlot = false;
  String? _error;
  String? _successMsg;

  bool get _isEdit => widget.existingPlot != null;

  @override
  void initState() {
    super.initState();
    final p = widget.existingPlot;
    _farmerNameCtrl = TextEditingController(text: p?.farmer.name ?? '');
    _phoneCtrl = TextEditingController(text: p?.farmer.phone ?? '');
    _plotTitleCtrl = TextEditingController(text: p?.plotTitle ?? '');
    _surveyNoCtrl = TextEditingController(text: p?.surveyNo ?? '');
    _boundaryCoords = List<LatLng>.from(p?.boundaryCoords ?? const []);

    if (!_isEdit && !widget.isAdmin) {
      if (widget.preselectedFarmerId != null &&
          widget.preselectedFarmerId!.isNotEmpty) {
        _useExistingFarmer = true;
        _selectedFarmerId = widget.preselectedFarmerId;
      }
      _loadExistingFarmers();
    }
  }

  Future<void> _loadExistingFarmers() async {
    setState(() => _loadingFarmers = true);
    try {
      final list = await _plotApi.listMyFarmers();
      if (!mounted) return;
      setState(() => _existingFarmers = list);
    } catch (_) {
      // Non-fatal; user can still register a new farmer
    } finally {
      if (mounted) setState(() => _loadingFarmers = false);
    }
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _farmerNameCtrl.dispose();
    _phoneCtrl.dispose();
    _aadhaarCtrl.dispose();
    _plotTitleCtrl.dispose();
    _surveyNoCtrl.dispose();
    _farmerSearchCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto(ImageSource source) async {
    final file = await _picker.pickImage(
      source: source,
      maxWidth: 1600,
      imageQuality: 85,
    );
    if (file != null && mounted) {
      setState(() => _pickedPhotoPath = file.path);
    }
  }

  OfficerFarmerOption? get _selectedFarmer {
    if (_selectedFarmerId == null) return null;
    for (final f in _existingFarmers) {
      if (f.id == _selectedFarmerId) return f;
    }
    return null;
  }

  Future<void> _submit({bool addAnother = false}) async {
    if (!_formKey.currentState!.validate()) return;

    final isExistingFlow = !_isEdit && _useExistingFarmer;

    if (isExistingFlow && (_selectedFarmerId == null || _selectedFarmerId!.isEmpty)) {
      setState(() => _error = 'Please select an existing farmer.');
      return;
    }
    if (!_isEdit && _pickedPhotoPath == null) {
      setState(() => _error = 'Please capture or select a plot photo.');
      return;
    }
    if (!_isEdit && !isExistingFlow && _signatureBytes == null) {
      setState(() => _error = 'Please capture the farmer digital signature.');
      return;
    }
    if (_boundaryCoords.length < 3) {
      setState(
        () => _error = 'Draw at least 3 boundary corners on the map.',
      );
      return;
    }

    setState(() {
      _saving = true;
      _error = null;
      _successMsg = null;
    });

    try {
      late final PlotRecord saved;
      if (_isEdit) {
        saved = await _plotApi.updatePlot(
          plotId: widget.existingPlot!.id,
          isAdmin: widget.isAdmin,
          farmerName: _farmerNameCtrl.text,
          phone: _phoneCtrl.text,
          aadhaar: _aadhaarCtrl.text,
          plotTitle: _plotTitleCtrl.text,
          surveyNo: _surveyNoCtrl.text,
          boundaryCoords: _boundaryCoords,
          plotPhotoPath: _pickedPhotoPath,
          signatureBytes: _signatureBytes,
        );
      } else if (isExistingFlow) {
        saved = await _plotApi.addPlotToExistingFarmer(
          farmerId: _selectedFarmerId!,
          plotTitle: _plotTitleCtrl.text,
          surveyNo: _surveyNoCtrl.text,
          boundaryCoords: _boundaryCoords,
          plotPhotoPath: _pickedPhotoPath!,
        );
      } else {
        saved = await _plotApi.createRegistration(
          farmerName: _farmerNameCtrl.text,
          phone: _phoneCtrl.text,
          aadhaar: _aadhaarCtrl.text,
          plotTitle: _plotTitleCtrl.text,
          surveyNo: _surveyNoCtrl.text,
          boundaryCoords: _boundaryCoords,
          plotPhotoPath: _pickedPhotoPath!,
          signatureBytes: _signatureBytes!,
        );
      }

      if (!mounted) return;
      _savedAnyPlot = true;

      if (addAnother && !_isEdit) {
        await _loadExistingFarmers();
        if (!mounted) return;
        setState(() {
          _useExistingFarmer = true;
          _selectedFarmerId = saved.farmer.id;
          _plotTitleCtrl.clear();
          _surveyNoCtrl.clear();
          _boundaryCoords = [];
          _pickedPhotoPath = null;
          _signatureBytes = null;
          _successMsg =
              'Saved "${saved.plotTitle}" for ${saved.farmer.name}. Enter the next plot below.';
        });
        _scrollController.animateTo(
          0,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      } else {
        Navigator.pop(context, true);
      }
    } catch (err) {
      if (!mounted) return;
      setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final existingPhotoUrl = widget.existingPlot != null
        ? ApiClient.instance.resolveMediaUrl(widget.existingPlot!.plotPhotoUrl)
        : null;
    final existingSigUrl = widget.existingPlot != null
        ? ApiClient.instance
            .resolveMediaUrl(widget.existingPlot!.farmer.signatureUrl)
        : null;

    final query = _farmerSearchCtrl.text.trim().toLowerCase();
    final filteredFarmers = _existingFarmers.where((f) {
      if (query.isEmpty) return true;
      return f.name.toLowerCase().contains(query) ||
          f.phone.contains(query) ||
          f.aadhaarMasked.toLowerCase().contains(query);
    }).toList();

    final showExistingMode = !_isEdit && _useExistingFarmer;
    final selectedFarmer = _selectedFarmer;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) {
          Navigator.pop(context, _savedAnyPlot);
        }
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(_isEdit ? 'Edit Plot Registration' : 'Register Land Plot'),
          leading: IconButton(
            icon: const Icon(Icons.arrow_back),
            onPressed: () => Navigator.pop(context, _savedAnyPlot),
          ),
        ),
        body: Form(
          key: _formKey,
          child: ListView(
            controller: _scrollController,
            padding: const EdgeInsets.all(16),
            children: [
              if (!_isEdit && !widget.isAdmin) ...[
                SegmentedButton<bool>(
                  segments: [
                    const ButtonSegment<bool>(
                      value: false,
                      icon: Icon(Icons.person_add_alt_1),
                      label: Text('New Farmer'),
                    ),
                    ButtonSegment<bool>(
                      value: true,
                      icon: const Icon(Icons.how_to_reg),
                      label: Text('Existing (${_existingFarmers.length})'),
                    ),
                  ],
                  selected: {_useExistingFarmer},
                  onSelectionChanged: (sel) {
                    setState(() {
                      _useExistingFarmer = sel.first;
                      _error = null;
                    });
                  },
                ),
                const SizedBox(height: 12),
              ],
              if (_error != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: Colors.red.shade50,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: Colors.red.shade200),
                  ),
                  child: Text(
                    _error!,
                    style: TextStyle(color: Colors.red.shade800),
                  ),
                ),
              ],
              if (_successMsg != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: Colors.green.shade50,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: Colors.green.shade300),
                  ),
                  child: Text(
                    _successMsg!,
                    style: TextStyle(
                      color: Colors.green.shade900,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
              if (showExistingMode)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          '1. Select Existing Farmer',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 10),
                        if (_loadingFarmers)
                          const Center(child: CircularProgressIndicator())
                        else if (_existingFarmers.isEmpty)
                          const Text(
                            'No registered farmers yet. Switch to "New Farmer" to register your first farmer.',
                          )
                        else ...[
                          TextField(
                            controller: _farmerSearchCtrl,
                            decoration: const InputDecoration(
                              labelText: 'Filter by name, phone, or last 4 Aadhaar',
                              prefixIcon: Icon(Icons.search),
                              border: OutlineInputBorder(),
                            ),
                            onChanged: (_) => setState(() {}),
                          ),
                          const SizedBox(height: 10),
                          DropdownButtonFormField<String>(
                            initialValue: filteredFarmers
                                    .any((f) => f.id == _selectedFarmerId)
                                ? _selectedFarmerId
                                : null,
                            isExpanded: true,
                            decoration: const InputDecoration(
                              labelText: 'Choose Farmer',
                              border: OutlineInputBorder(),
                            ),
                            items: filteredFarmers
                                .map(
                                  (f) => DropdownMenuItem(
                                    value: f.id,
                                    child: Text(
                                      '${f.name} • ${f.phone} (${f.plotCount} plots)',
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                )
                                .toList(),
                            onChanged: (val) =>
                                setState(() => _selectedFarmerId = val),
                            validator: (v) => (v == null || v.isEmpty)
                                ? 'Select a farmer'
                                : null,
                          ),
                          if (selectedFarmer != null) ...[
                            const SizedBox(height: 12),
                            Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF4F7F5),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: Colors.grey.shade300),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    selectedFarmer.name,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    'Phone: ${selectedFarmer.phone} • Aadhaar: ${selectedFarmer.aadhaarMasked}',
                                    style: TextStyle(
                                      fontSize: 13,
                                      color: Colors.grey.shade700,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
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
                                      ApiClient.instance.resolveMediaUrl(
                                        selectedFarmer.signatureUrl,
                                      ),
                                      fit: BoxFit.contain,
                                      errorBuilder: (_, _, _) => const Center(
                                        child: Text('Signature on file'),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ],
                      ],
                    ),
                  ),
                )
              else
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          '1. Farmer Details & Signature',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _farmerNameCtrl,
                          decoration: const InputDecoration(
                            labelText: 'Farmer Full Name',
                            border: OutlineInputBorder(),
                          ),
                          validator: (v) => (v == null || v.trim().length < 2)
                              ? 'Enter farmer name'
                              : null,
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _phoneCtrl,
                          keyboardType: TextInputType.phone,
                          maxLength: 10,
                          decoration: const InputDecoration(
                            labelText: 'Phone Number (10 digits)',
                            border: OutlineInputBorder(),
                          ),
                          validator: (v) =>
                              !RegExp(r'^[6-9]\d{9}$').hasMatch(v?.trim() ?? '')
                                  ? 'Enter valid 10-digit mobile number'
                                  : null,
                        ),
                        const SizedBox(height: 8),
                        TextFormField(
                          controller: _aadhaarCtrl,
                          keyboardType: TextInputType.number,
                          maxLength: 12,
                          decoration: InputDecoration(
                            labelText: _isEdit
                                ? 'Aadhaar Number (blank = keep existing)'
                                : 'Aadhaar Card Number (12 digits)',
                            border: const OutlineInputBorder(),
                          ),
                          validator: (v) {
                            final val = v?.trim() ?? '';
                            if (_isEdit && val.isEmpty) return null;
                            return !RegExp(r'^\d{12}$').hasMatch(val)
                                ? 'Aadhaar must be 12 digits'
                                : null;
                          },
                        ),
                        const SizedBox(height: 12),
                        const Text(
                          'Digital Signature',
                          style: TextStyle(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 6),
                        SignaturePadWidget(
                          existingUrl: existingSigUrl,
                          onChanged: (bytes) => _signatureBytes = bytes,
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
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        '2. Plot Information & Photo',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _plotTitleCtrl,
                        decoration: const InputDecoration(
                          labelText: 'Plot Title',
                          border: OutlineInputBorder(),
                        ),
                        validator: (v) => (v == null || v.trim().length < 2)
                            ? 'Enter plot title'
                            : null,
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _surveyNoCtrl,
                        decoration: const InputDecoration(
                          labelText: 'Plot Survey No.',
                          border: OutlineInputBorder(),
                        ),
                        validator: (v) => (v == null || v.trim().isEmpty)
                            ? 'Enter survey number'
                            : null,
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () => _pickPhoto(ImageSource.camera),
                              icon: const Icon(Icons.camera_alt_outlined),
                              label: const Text('Camera'),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () => _pickPhoto(ImageSource.gallery),
                              icon: const Icon(Icons.photo_library_outlined),
                              label: const Text('Gallery'),
                            ),
                          ),
                        ],
                      ),
                      if (_pickedPhotoPath != null) ...[
                        const SizedBox(height: 12),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: Image.file(
                            File(_pickedPhotoPath!),
                            height: 180,
                            fit: BoxFit.cover,
                          ),
                        ),
                      ] else if (existingPhotoUrl != null) ...[
                        const SizedBox(height: 12),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: Image.network(
                            existingPhotoUrl,
                            height: 180,
                            fit: BoxFit.cover,
                            errorBuilder: (_, _, _) => const SizedBox.shrink(),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        '3. Draw Plot Polygon Boundary',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Tap corners on the map or tap "Add GPS Corner" while walking the field.',
                        style: TextStyle(
                          fontSize: 13,
                          color: Colors.grey.shade700,
                        ),
                      ),
                      const SizedBox(height: 12),
                      PolygonMapWidget(
                        boundaryCoords: _boundaryCoords,
                        editable: true,
                        onChanged: (next) =>
                            setState(() => _boundaryCoords = next),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              if (!_isEdit) ...[
                OutlinedButton.icon(
                  onPressed:
                      _saving ? null : () => _submit(addAnother: true),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  icon: const Icon(Icons.add_circle_outline),
                  label: const Text(
                    'Save & Add Another Plot',
                    style: TextStyle(fontSize: 15),
                  ),
                ),
                const SizedBox(height: 10),
              ],
              FilledButton.icon(
                onPressed: _saving ? null : () => _submit(addAnother: false),
                style: FilledButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 15),
                ),
                icon: const Icon(Icons.save_outlined),
                label: Text(
                  _saving
                      ? 'Saving...'
                      : (_isEdit ? 'Save Changes' : 'Submit Registration'),
                  style: const TextStyle(fontSize: 16),
                ),
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}
