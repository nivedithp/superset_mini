import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../models/drive.dart';
import '../../services/student_service.dart';
import '../../widgets/eligibility_badge.dart';
import '../../widgets/empty_state.dart';

class StudentDrivesTab extends StatefulWidget {
  const StudentDrivesTab({super.key});

  @override
  State<StudentDrivesTab> createState() => _StudentDrivesTabState();
}

class _StudentDrivesTabState extends State<StudentDrivesTab> {
  final StudentService _studentService = StudentService();
  List<Drive> _drives = [];
  bool _loading = true;
  String? _error;
  String? _applyingDriveId;

  @override
  void initState() {
    super.initState();
    _loadDrives();
  }

  Future<void> _loadDrives() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final list = await _studentService.getDrives();
      if (mounted) {
        setState(() {
          _drives = list;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  Future<void> _apply(Drive drive) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Apply to ${drive.companyName}?'),
        content: Text(
          'Role: ${drive.jobRole}\nPackage: ${drive.package} LPA\n\nAre you sure you want to submit your application with your current profile?',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF4F46E5), foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Confirm Apply'),
          ),
        ],
      ),
    );

    if (confirm != true) return;

    setState(() => _applyingDriveId = drive.id);

    try {
      await _studentService.applyToDrive(drive.id);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Successfully applied to ${drive.companyName}!'),
            backgroundColor: Colors.green,
          ),
        );
        _loadDrives();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.toString()), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _applyingDriveId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: Colors.red),
              const SizedBox(height: 12),
              Text(_error!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.red)),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: _loadDrives,
                icon: const Icon(Icons.refresh),
                label: const Text('Try Again'),
              ),
            ],
          ),
        ),
      );
    }

    if (_drives.isEmpty) {
      return RefreshIndicator(
        onRefresh: _loadDrives,
        child: const EmptyState(
          icon: Icons.business_center_outlined,
          title: 'No Active Placement Drives',
          message: 'There are currently no placement drives open for applications. Check back soon!',
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadDrives,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _drives.length,
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final drive = _drives[index];
          final isEligible = drive.eligibility?.isEligible ?? false;
          final isApplying = _applyingDriveId == drive.id;

          return Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: BorderSide(color: Colors.grey.shade200),
            ),
            color: Colors.white,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEEF2FF),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Center(
                          child: Text(
                            drive.companyName.isNotEmpty ? drive.companyName[0] : 'C',
                            style: const TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: Color(0xFF4338CA),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              drive.jobRole,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                                color: Color(0xFF0F172A),
                              ),
                            ),
                            Text(
                              drive.companyName,
                              style: TextStyle(
                                fontSize: 13,
                                color: Colors.grey.shade600,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                      EligibilityBadge(
                        isEligible: isEligible,
                        reasons: drive.eligibility?.reasons ?? [],
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  Text(
                    drive.description,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 13, color: Colors.grey.shade700, height: 1.4),
                  ),
                  const SizedBox(height: 14),

                  // Drive Criteria & Info Chips
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      _buildInfoChip(
                        Icons.payments_outlined,
                        '${drive.package} LPA',
                        Colors.green.shade800,
                        Colors.green.shade50,
                      ),
                      if (drive.location != null && drive.location!.isNotEmpty)
                        _buildInfoChip(
                          Icons.location_on_outlined,
                          drive.location!,
                          const Color(0xFF475569),
                          const Color(0xFFF1F5F9),
                        ),
                      _buildInfoChip(
                        Icons.school_outlined,
                        'Min ${drive.minCgpa} CGPA',
                        Colors.indigo.shade800,
                        Colors.indigo.shade50,
                      ),
                      _buildInfoChip(
                        Icons.hourglass_empty_outlined,
                        'Deadline: ${DateFormat('d MMM, yyyy').format(drive.deadline)}',
                        Colors.amber.shade900,
                        Colors.amber.shade50,
                      ),
                    ],
                  ),

                  if (!isEligible && (drive.eligibility?.reasons.isNotEmpty ?? false)) ...[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.red.shade50,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.info_outline, size: 14, color: Colors.red.shade800),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              drive.eligibility!.reasons.join(', '),
                              style: TextStyle(fontSize: 11, color: Colors.red.shade900),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],

                  const SizedBox(height: 16),
                  const Divider(height: 1),
                  const SizedBox(height: 12),

                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Branches: ${drive.allowedBranches.join(", ")}',
                        style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                      ),
                      if (drive.hasApplied)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                          decoration: BoxDecoration(
                            color: Colors.green.shade100,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            children: [
                              Icon(Icons.check, size: 16, color: Colors.green.shade800),
                              const SizedBox(width: 4),
                              Text(
                                'Applied',
                                style: TextStyle(
                                  color: Colors.green.shade900,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 13,
                                ),
                              ),
                            ],
                          ),
                        )
                      else
                        ElevatedButton(
                          onPressed: (isEligible && !drive.isExpired && !isApplying)
                              ? () => _apply(drive)
                              : null,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4F46E5),
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
                          ),
                          child: isApplying
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                )
                              : const Text('Apply Now', style: TextStyle(fontWeight: FontWeight.bold)),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildInfoChip(IconData icon, String text, Color fg, Color bg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: fg),
          const SizedBox(width: 4),
          Text(text, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: fg)),
        ],
      ),
    );
  }
}
