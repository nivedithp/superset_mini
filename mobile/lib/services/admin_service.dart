import '../models/user.dart';
import '../models/drive.dart';
import 'api_service.dart';

class AdminAnalytics {
  final int totalStudents;
  final int registeredStudents;
  final int totalDrives;
  final int activeDrives;
  final int totalApplications;
  final int totalOffers;

  AdminAnalytics({
    required this.totalStudents,
    required this.registeredStudents,
    required this.totalDrives,
    required this.activeDrives,
    required this.totalApplications,
    required this.totalOffers,
  });

  factory AdminAnalytics.fromJson(Map<String, dynamic> json) {
    final overview = json['overview'] is Map<String, dynamic> ? json['overview'] as Map<String, dynamic> : json;
    final drives = json['drives'] is Map<String, dynamic> ? json['drives'] as Map<String, dynamic> : {};
    final funnel = json['applicationFunnel'] is Map<String, dynamic> ? json['applicationFunnel'] as Map<String, dynamic> : {};

    int totalApps = 0;
    funnel.forEach((_, v) {
      if (v is num) totalApps += v.toInt();
    });

    return AdminAnalytics(
      totalStudents: (overview['totalStudents'] as num?)?.toInt() ?? (json['totalStudents'] as num?)?.toInt() ?? 0,
      registeredStudents: (overview['registeredStudents'] as num?)?.toInt() ?? (json['registeredStudents'] as num?)?.toInt() ?? 0,
      totalDrives: (drives['total'] as num?)?.toInt() ?? (json['totalDrives'] as num?)?.toInt() ?? 0,
      activeDrives: (drives['active'] as num?)?.toInt() ?? (json['activeDrives'] as num?)?.toInt() ?? 0,
      totalApplications: totalApps > 0 ? totalApps : ((json['totalApplications'] as num?)?.toInt() ?? 0),
      totalOffers: (overview['placedStudents'] as num?)?.toInt() ?? (funnel['Offered'] as num?)?.toInt() ?? (json['totalOffers'] as num?)?.toInt() ?? 0,
    );
  }
}

class AuditLogItem {
  final String id;
  final String action;
  final String? actorEmail;
  final Map<String, dynamic>? meta;
  final DateTime createdAt;

  AuditLogItem({
    required this.id,
    required this.action,
    this.actorEmail,
    this.meta,
    required this.createdAt,
  });

  factory AuditLogItem.fromJson(Map<String, dynamic> json) {
    String? email;
    if (json['performedBy'] != null && json['performedBy'] is Map<String, dynamic>) {
      final pb = json['performedBy'] as Map<String, dynamic>;
      email = pb['name']?.toString() ?? pb['email']?.toString() ?? pb['role']?.toString();
    } else if (json['actor'] != null && json['actor'] is Map<String, dynamic>) {
      final a = json['actor'] as Map<String, dynamic>;
      email = a['email']?.toString() ?? a['name']?.toString();
    } else if (json['performedBy'] != null) {
      email = json['performedBy'].toString();
    }

    final createdStr = json['createdAt']?.toString() ?? json['timestamp']?.toString();
    final dt = createdStr != null ? DateTime.tryParse(createdStr) : null;

    Map<String, dynamic>? metaMap;
    if (json['meta'] is Map<String, dynamic>) {
      metaMap = json['meta'] as Map<String, dynamic>;
    } else if (json['details'] is Map<String, dynamic>) {
      metaMap = json['details'] as Map<String, dynamic>;
    }

    return AuditLogItem(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      action: json['action'] as String? ?? '',
      actorEmail: email,
      meta: metaMap,
      createdAt: dt ?? DateTime.now(),
    );
  }
}

class AdminService {
  final ApiService _api = ApiService();

  Future<AdminAnalytics> getAnalytics() async {
    final res = await _api.get('/admin/analytics');
    final data = (res['analytics'] ?? res['metrics'] ?? res) as Map<String, dynamic>;
    return AdminAnalytics.fromJson(data);
  }

  Future<List<Drive>> getDrives() async {
    final res = await _api.get('/admin/drives');
    final list = res['drives'] as List<dynamic>? ?? [];
    return list.map((e) => Drive.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<Drive> createDrive(Map<String, dynamic> driveData) async {
    final res = await _api.post('/admin/drives', driveData);
    return Drive.fromJson(res['drive'] as Map<String, dynamic>);
  }

  Future<List<User>> getStudents({String? q, String? department, bool? registered}) async {
    String query = '?limit=100';
    if (q != null && q.isNotEmpty) query += '&q=${Uri.encodeComponent(q)}';
    if (department != null && department.isNotEmpty && department != 'ALL') {
      query += '&department=${Uri.encodeComponent(department)}';
    }
    if (registered != null) query += '&registered=$registered';

    final res = await _api.get('/admin/students$query');
    final list = res['students'] as List<dynamic>? ?? [];
    return list.map((e) => User.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<User> createStudent({
    required String name,
    required String email,
    required String rollNumber,
    required String department,
    required double cgpa,
    required int activeBacklogs,
  }) async {
    final res = await _api.post('/admin/students', {
      'name': name.trim(),
      'email': email.trim().toLowerCase(),
      'rollNumber': rollNumber.trim().toUpperCase(),
      'department': department.trim().toUpperCase(),
      'cgpa': cgpa,
      'activeBacklogs': activeBacklogs,
    });
    return User.fromJson(res['student'] as Map<String, dynamic>);
  }

  Future<List<User>> getRecruiters() async {
    final res = await _api.get('/admin/recruiters');
    final list = res['recruiters'] as List<dynamic>? ?? [];
    return list.map((e) => User.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<User> createRecruiter({
    required String name,
    required String email,
    required String company,
    required String password,
  }) async {
    final res = await _api.post('/admin/recruiters', {
      'name': name.trim(),
      'email': email.trim().toLowerCase(),
      'company': company.trim(),
      'password': password,
    });
    return User.fromJson(res['recruiter'] as Map<String, dynamic>);
  }

  Future<List<AuditLogItem>> getAuditLogs() async {
    final res = await _api.get('/admin/audit-logs');
    final list = res['logs'] as List<dynamic>? ?? [];
    return list.map((e) => AuditLogItem.fromJson(e as Map<String, dynamic>)).toList();
  }
}
