import '../models/drive.dart';
import '../models/application.dart';
import 'api_service.dart';

class RecruiterService {
  final ApiService _api = ApiService();

  Future<List<Drive>> getDrives() async {
    final res = await _api.get('/recruiter/drives');
    final list = res['drives'] as List<dynamic>? ?? [];
    return list.map((e) => Drive.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<Map<String, dynamic>> getDriveApplicants(String driveId) async {
    final res = await _api.get('/recruiter/drives/$driveId/applicants');
    final drive = Drive.fromJson(res['drive'] as Map<String, dynamic>);
    final appsList = (res['applicants'] ?? res['applications']) as List<dynamic>? ?? [];
    final applications = appsList.map((e) => Application.fromJson(e as Map<String, dynamic>)).toList();
    return {
      'drive': drive,
      'applications': applications,
    };
  }

  Future<Application> updateApplicantStatus({
    required String applicationId,
    required String status,
    String? remarks,
    double? offerCtc,
    Map<String, dynamic>? interviewSlot,
  }) async {
    final body = <String, dynamic>{
      'status': status,
    };
    if (remarks != null && remarks.isNotEmpty) body['remarks'] = remarks;
    if (offerCtc != null) body['offerCtc'] = offerCtc;
    if (interviewSlot != null) body['interviewSlot'] = interviewSlot;

    final res = await _api.patch('/recruiter/applications/$applicationId/status', body);
    return Application.fromJson(res['application'] as Map<String, dynamic>);
  }
}
