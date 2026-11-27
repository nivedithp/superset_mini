import 'package:flutter/material.dart';
import '../../models/application.dart';
import '../../models/drive.dart';
import '../../services/recruiter_service.dart';
import '../../widgets/status_badge.dart';
import '../../widgets/empty_state.dart';

class RecruiterDriveDetail extends StatefulWidget {
  final String driveId;

  const RecruiterDriveDetail({super.key, required this.driveId});

  @override
  State<RecruiterDriveDetail> createState() => _RecruiterDriveDetailState();
}

class _RecruiterDriveDetailState extends State<RecruiterDriveDetail> {
  final RecruiterService _recruiterService = RecruiterService();
  Drive? _drive;
  List<Application> _allApplications = [];
  String _selectedFilter = 'ALL';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadApplicants();
  }

  Future<void> _loadApplicants() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final data = await _recruiterService.getDriveApplicants(widget.driveId);
      if (mounted) {
        setState(() {
          _drive = data['drive'] as Drive?;
          _allApplications = data['applications'] as List<Application>;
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

  List<Application> get _filteredApplications {
    if (_selectedFilter == 'ALL') return _allApplications;
    return _allApplications.where((a) => a.status.toUpperCase() == _selectedFilter).toList();
  }

  void _showUpdateStatusSheet(Application app) {
    String newStatus = app.status;
    final remarksController = TextEditingController();
    final ctcController = TextEditingController(text: app.offerCtc?.toString() ?? _drive?.package.toString() ?? '');
    DateTime interviewDate = DateTime.now().add(const Duration(days: 2));
    String interviewMode = 'Online';
    final locationController = TextEditingController(text: 'Google Meet / Zoom');

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => StatefulBuilder(
        builder: (context, setModalState) => Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(context).viewInsets.bottom + 20,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Update: ${app.student?.name ?? "Applicant"}',
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                    ),
                    IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
                  ],
                ),
                const SizedBox(height: 12),

                const Text('Select Next Stage', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 8),

                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: ['Shortlisted', 'OA', 'Interview', 'Offered', 'Rejected'].map((s) {
                    final sel = newStatus == s;
                    return ChoiceChip(
                      label: Text(s),
                      selected: sel,
                      onSelected: (val) {
                        if (val) setModalState(() => newStatus = s);
                      },
                    );
                  }).toList(),
                ),
                const SizedBox(height: 16),

                if (newStatus == 'Offered') ...[
                  TextField(
                    controller: ctcController,
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    decoration: const InputDecoration(
                      labelText: 'Offer CTC (LPA)',
                      prefixIcon: Icon(Icons.currency_rupee),
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 14),
                ],

                if (newStatus == 'Interview') ...[
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Interview Date & Time', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                    subtitle: Text('${interviewDate.toLocal()}'.split('.')[0]),
                    trailing: const Icon(Icons.calendar_today),
                    onTap: () async {
                      final d = await showDatePicker(
                        context: context,
                        initialDate: interviewDate,
                        firstDate: DateTime.now(),
                        lastDate: DateTime.now().add(const Duration(days: 90)),
                      );
                      if (d != null && context.mounted) {
                        final t = await showTimePicker(
                          context: context,
                          initialTime: TimeOfDay.fromDateTime(interviewDate),
                        );
                        if (t != null) {
                          setModalState(() {
                            interviewDate = DateTime(d.year, d.month, d.day, t.hour, t.minute);
                          });
                        }
                      }
                    },
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    initialValue: interviewMode,
                    decoration: const InputDecoration(labelText: 'Interview Mode', border: OutlineInputBorder()),
                    items: const [
                      DropdownMenuItem(value: 'Online', child: Text('Online')),
                      DropdownMenuItem(value: 'Onsite', child: Text('Onsite')),
                    ],
                    onChanged: (val) => setModalState(() => interviewMode = val ?? 'Online'),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: locationController,
                    decoration: const InputDecoration(
                      labelText: 'Meeting Link / Room',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 14),
                ],

                TextField(
                  controller: remarksController,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Remarks / Feedback (optional)',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 18),

                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0F766E),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  onPressed: () async {
                    final messenger = ScaffoldMessenger.of(context);
                    Navigator.pop(ctx);
                    try {
                      Map<String, dynamic>? slot;
                      if (newStatus == 'Interview') {
                        slot = {
                          'startsAt': interviewDate.toIso8601String(),
                          'mode': interviewMode,
                          'location': locationController.text.trim(),
                          'durationMinutes': 45,
                        };
                      }

                      double? offer;
                      if (newStatus == 'Offered') {
                        offer = double.tryParse(ctcController.text.trim());
                      }

                      await _recruiterService.updateApplicantStatus(
                        applicationId: app.id,
                        status: newStatus,
                        remarks: remarksController.text.trim(),
                        offerCtc: offer,
                        interviewSlot: slot,
                      );

                      if (mounted) {
                        messenger.showSnackBar(
                          SnackBar(
                            content: Text('Applicant marked as $newStatus'),
                            backgroundColor: Colors.green,
                          ),
                        );
                        _loadApplicants();
                      }
                    } catch (e) {
                      if (mounted) {
                        messenger.showSnackBar(
                          SnackBar(content: Text(e.toString()), backgroundColor: Colors.red),
                        );
                      }
                    }
                  },
                  child: const Text('Update Status', style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(_drive?.jobRole ?? 'Drive Applicants'),
        backgroundColor: const Color(0xFF0F766E),
        foregroundColor: Colors.white,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: Colors.red)))
              : Column(
                  children: [
                    // Drive Info Header
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(16),
                      color: Colors.white,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _drive?.companyName ?? '',
                            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Package: ${_drive?.package} LPA • Min CGPA: ${_drive?.minCgpa} • Max Backlogs: ${_drive?.maxBacklogs}',
                            style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
                          ),
                          const SizedBox(height: 12),

                          // Filter chips
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: ['ALL', 'APPLIED', 'SHORTLISTED', 'OA', 'INTERVIEW', 'OFFERED', 'REJECTED'].map((filter) {
                                final sel = _selectedFilter == filter;
                                return Padding(
                                  padding: const EdgeInsets.only(right: 6),
                                  child: FilterChip(
                                    label: Text(filter, style: TextStyle(fontSize: 11, fontWeight: sel ? FontWeight.bold : FontWeight.normal)),
                                    selected: sel,
                                    selectedColor: const Color(0xFFCCFBF1),
                                    checkmarkColor: const Color(0xFF0F766E),
                                    onSelected: (v) => setState(() => _selectedFilter = filter),
                                  ),
                                );
                              }).toList(),
                            ),
                          ),
                        ],
                      ),
                    ),

                    const Divider(height: 1),

                    // Applicants list
                    Expanded(
                      child: _filteredApplications.isEmpty
                          ? const EmptyState(
                              icon: Icons.people_outline,
                              title: 'No Applicants Found',
                              message: 'No applicants found matching the selected stage filter.',
                            )
                          : ListView.separated(
                              padding: const EdgeInsets.all(16),
                              itemCount: _filteredApplications.length,
                              separatorBuilder: (_, _) => const SizedBox(height: 12),
                              itemBuilder: (context, index) {
                                final app = _filteredApplications[index];
                                final student = app.student;
                                final prof = student?.profile;

                                return Card(
                                  elevation: 0,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(14),
                                    side: BorderSide(color: Colors.grey.shade200),
                                  ),
                                  color: Colors.white,
                                  child: Padding(
                                    padding: const EdgeInsets.all(16),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                          children: [
                                            Expanded(
                                              child: Column(
                                                crossAxisAlignment: CrossAxisAlignment.start,
                                                children: [
                                                  Text(
                                                    student?.name ?? 'Student',
                                                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                                                  ),
                                                  Text(
                                                    '${prof?.rollNumber ?? ""} • ${prof?.department ?? ""}',
                                                    style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                                                  ),
                                                ],
                                              ),
                                            ),
                                            StatusBadge(status: app.status),
                                          ],
                                        ),
                                        const SizedBox(height: 10),
                                        Row(
                                          children: [
                                            Text(
                                              'CGPA: ${prof?.cgpa != null ? prof!.cgpa!.toStringAsFixed(1) : "N/A"}',
                                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                                            ),
                                            const SizedBox(width: 14),
                                            Text(
                                              'Backlogs: ${prof?.activeBacklogs ?? 0}',
                                              style: TextStyle(
                                                fontSize: 12,
                                                color: (prof?.activeBacklogs ?? 0) > 0 ? Colors.red : Colors.grey.shade700,
                                              ),
                                            ),
                                          ],
                                        ),
                                        if (prof?.resumeUrl != null && prof!.resumeUrl!.isNotEmpty) ...[
                                          const SizedBox(height: 8),
                                          Row(
                                            children: [
                                              const Icon(Icons.link, size: 14, color: Color(0xFF0F766E)),
                                              const SizedBox(width: 4),
                                              Expanded(
                                                child: Text(
                                                  prof.resumeUrl!,
                                                  style: const TextStyle(fontSize: 12, color: Color(0xFF0F766E)),
                                                  overflow: TextOverflow.ellipsis,
                                                ),
                                              ),
                                            ],
                                          ),
                                        ],
                                        const SizedBox(height: 12),
                                        const Divider(height: 1),
                                        const SizedBox(height: 8),
                                        Row(
                                          mainAxisAlignment: MainAxisAlignment.end,
                                          children: [
                                            OutlinedButton.icon(
                                              onPressed: () => _showUpdateStatusSheet(app),
                                              icon: const Icon(Icons.edit_note, size: 18),
                                              label: const Text('Move Stage'),
                                              style: OutlinedButton.styleFrom(
                                                foregroundColor: const Color(0xFF0F766E),
                                                side: const BorderSide(color: Color(0xFF0F766E)),
                                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                              ),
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
                  ],
                ),
    );
  }
}
