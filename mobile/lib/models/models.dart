import 'package:latlong2/latlong.dart';

class AppUser {
  final String id;
  final String name;
  final String email;
  final String? phone;
  final String role;
  final bool isActive;

  const AppUser({
    required this.id,
    required this.name,
    required this.email,
    this.phone,
    required this.role,
    this.isActive = true,
  });

  bool get isAdmin => role == 'admin';
  bool get isFieldOfficer => role == 'field_officer';

  factory AppUser.fromJson(Map<String, dynamic> json) {
    return AppUser(
      id: json['id'].toString(),
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      phone: json['phone']?.toString(),
      role: json['role']?.toString() ?? 'field_officer',
      isActive: json['is_active'] as bool? ?? true,
    );
  }
}

class FarmerInfo {
  final String id;
  final String name;
  final String phone;
  final String aadhaarMasked;
  final String signatureUrl;

  const FarmerInfo({
    required this.id,
    required this.name,
    required this.phone,
    required this.aadhaarMasked,
    required this.signatureUrl,
  });

  factory FarmerInfo.fromJson(Map<String, dynamic> json) {
    return FarmerInfo(
      id: json['id'].toString(),
      name: json['name']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      aadhaarMasked: json['aadhaar_masked']?.toString() ?? '',
      signatureUrl: json['signature_url']?.toString() ?? '',
    );
  }
}

class OfficerRef {
  final String id;
  final String name;
  final String email;

  const OfficerRef({
    required this.id,
    required this.name,
    required this.email,
  });

  factory OfficerRef.fromJson(Map<String, dynamic> json) {
    return OfficerRef(
      id: json['id'].toString(),
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
    );
  }
}

class PlotRecord {
  final String id;
  final String plotTitle;
  final String surveyNo;
  final double latitude;
  final double longitude;
  final List<LatLng> boundaryCoords;
  final double areaAcres;
  final String plotPhotoUrl;
  final FarmerInfo farmer;
  final OfficerRef fieldOfficer;

  const PlotRecord({
    required this.id,
    required this.plotTitle,
    required this.surveyNo,
    required this.latitude,
    required this.longitude,
    required this.boundaryCoords,
    required this.areaAcres,
    required this.plotPhotoUrl,
    required this.farmer,
    required this.fieldOfficer,
  });

  factory PlotRecord.fromJson(Map<String, dynamic> json) {
    final rawBoundary = (json['boundary_coords'] as List<dynamic>?) ?? [];
    final boundary = rawBoundary
        .map((pt) {
          final m = pt as Map<String, dynamic>;
          return LatLng(
            (m['lat'] as num).toDouble(),
            (m['lng'] as num).toDouble(),
          );
        })
        .toList();

    return PlotRecord(
      id: json['id'].toString(),
      plotTitle: json['plot_title']?.toString() ?? '',
      surveyNo: json['survey_no']?.toString() ?? '',
      latitude: (json['latitude'] as num?)?.toDouble() ?? 0,
      longitude: (json['longitude'] as num?)?.toDouble() ?? 0,
      boundaryCoords: boundary,
      areaAcres: (json['area_acres'] as num?)?.toDouble() ?? 0,
      plotPhotoUrl: json['plot_photo_url']?.toString() ?? '',
      farmer: FarmerInfo.fromJson(
        (json['farmer'] as Map<String, dynamic>?) ?? {},
      ),
      fieldOfficer: OfficerRef.fromJson(
        (json['field_officer'] as Map<String, dynamic>?) ?? {},
      ),
    );
  }
}

class OfficerSummary {
  final String id;
  final String name;
  final String email;
  final String? phone;
  final bool isActive;
  final int farmerCount;
  final int plotCount;

  const OfficerSummary({
    required this.id,
    required this.name,
    required this.email,
    this.phone,
    required this.isActive,
    required this.farmerCount,
    required this.plotCount,
  });

  factory OfficerSummary.fromJson(Map<String, dynamic> json) {
    return OfficerSummary(
      id: json['id'].toString(),
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      phone: json['phone']?.toString(),
      isActive: json['is_active'] as bool? ?? true,
      farmerCount: (json['farmer_count'] as num?)?.toInt() ?? 0,
      plotCount: (json['plot_count'] as num?)?.toInt() ?? 0,
    );
  }
}

class FarmerWithPlots {
  final String id;
  final String name;
  final String phone;
  final String aadhaarMasked;
  final String signatureUrl;
  final List<PlotRecord> plots;

  const FarmerWithPlots({
    required this.id,
    required this.name,
    required this.phone,
    required this.aadhaarMasked,
    required this.signatureUrl,
    required this.plots,
  });

  factory FarmerWithPlots.fromJson(Map<String, dynamic> json) {
    final rawPlots = (json['plots'] as List<dynamic>?) ?? [];
    return FarmerWithPlots(
      id: json['id'].toString(),
      name: json['name']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      aadhaarMasked: json['aadhaar_masked']?.toString() ?? '',
      signatureUrl: json['signature_url']?.toString() ?? '',
      plots: rawPlots
          .map((p) => PlotRecord.fromJson(p as Map<String, dynamic>))
          .toList(),
    );
  }
}

class OfficerFarmerOption {
  final String id;
  final String name;
  final String phone;
  final String aadhaarMasked;
  final String signatureUrl;
  final int plotCount;

  const OfficerFarmerOption({
    required this.id,
    required this.name,
    required this.phone,
    required this.aadhaarMasked,
    required this.signatureUrl,
    required this.plotCount,
  });

  factory OfficerFarmerOption.fromJson(Map<String, dynamic> json) {
    return OfficerFarmerOption(
      id: json['id'].toString(),
      name: json['name']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      aadhaarMasked: json['aadhaar_masked']?.toString() ?? '',
      signatureUrl: json['signature_url']?.toString() ?? '',
      plotCount: (json['plot_count'] as num?)?.toInt() ?? 0,
    );
  }
}
