import 'dart:typed_data';
import 'package:material_ui/material_ui.dart';
import 'package:signature/signature.dart';

class SignaturePadWidget extends StatefulWidget {
  final ValueChanged<Uint8List?> onChanged;
  final String? existingUrl;

  const SignaturePadWidget({
    super.key,
    required this.onChanged,
    this.existingUrl,
  });

  @override
  State<SignaturePadWidget> createState() => _SignaturePadWidgetState();
}

class _SignaturePadWidgetState extends State<SignaturePadWidget> {
  late final SignatureController _controller;
  bool _hasDrawn = false;

  @override
  void initState() {
    super.initState();
    _controller = SignatureController(
      penStrokeWidth: 3,
      penColor: const Color(0xFF0F1F17),
      exportBackgroundColor: Colors.white,
      onDrawEnd: _exportSignature,
    );
  }

  Future<void> _exportSignature() async {
    if (_controller.isEmpty) return;
    final bytes = await _controller.toPngBytes();
    if (!mounted) return;
    setState(() => _hasDrawn = bytes != null);
    widget.onChanged(bytes);
  }

  void _clear() {
    _controller.clear();
    setState(() => _hasDrawn = false);
    widget.onChanged(null);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (widget.existingUrl != null && !_hasDrawn) ...[
          Text(
            'Current saved signature (sign below only to replace):',
            style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
          ),
          const SizedBox(height: 6),
          Container(
            height: 90,
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: Colors.grey.shade300),
            ),
            child: Image.network(
              widget.existingUrl!,
              fit: BoxFit.contain,
              errorBuilder: (_, _, _) =>
                  const Center(child: Text('Unable to load existing signature')),
            ),
          ),
          const SizedBox(height: 10),
        ],
        Container(
          height: 165,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: Colors.grey.shade400),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: Signature(
              controller: _controller,
              backgroundColor: Colors.white,
            ),
          ),
        ),
        const SizedBox(height: 6),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              _hasDrawn ? 'Signature captured' : 'Draw farmer signature above',
              style: TextStyle(
                fontSize: 12,
                color: _hasDrawn ? const Color(0xFF15803D) : Colors.grey.shade600,
              ),
            ),
            TextButton.icon(
              onPressed: _clear,
              icon: const Icon(Icons.cleaning_services_outlined, size: 16),
              label: const Text('Clear'),
            ),
          ],
        ),
      ],
    );
  }
}
