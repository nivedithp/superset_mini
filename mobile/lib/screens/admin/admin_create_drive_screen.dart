import 'package:flutter/material.dart';
import '../../models/user.dart';
import '../../services/admin_service.dart';

class AdminCreateDriveScreen extends StatefulWidget {
  final List<User> recruiters;

  const AdminCreateDriveScreen({super.key, required this.recruiters});

  @override
  State<AdminCreateDriveScreen> createState() => _AdminCreateDriveScreenState();
}

class _AdminCreateDriveScreenState extends State<AdminCreateDriveScreen> {
  final _formKey = GlobalKey<FormState>();
  final _adminService = AdminService();

  final _companyController = TextEditingController();
  final _roleController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _locationController = TextEditingController();
  final _packageController = TextEditingController(text: '12');
  final _minCgpaController = TextEditingController(text: '7.0');
  final _maxBacklogsController = TextEditingController(text: '0');

  final List<String> _branches = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'];
  final Set<String> _selectedBranches = {'CSE', 'IT'};
  String? _selectedRecruiterId;
  DateTime _deadline = DateTime.now().add(const Duration(days: 30));
  bool _submitting = false;

  @override
  void dispose() {
    _companyController.dispose();
    _roleController.dispose();
    _descriptionController.dispose();
    _locationController.dispose();
    _packageController.dispose();
    _minCgpaController.dispose();
    _maxBacklogsController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedBranches.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Select at least one allowed branch'), backgroundColor: Colors.red),
      );
      return;
    }

    setState(() => _submitting = true);

    try {
      final driveData = {
        'companyName': _companyController.text.trim(),
        'jobRole': _roleController.text.trim(),
        'description': _descriptionController.text.trim(),
        'location': _locationController.text.trim(),
        'package': double.parse(_packageController.text.trim()),
        'minCgpa': double.parse(_minCgpaController.text.trim()),
        'maxBacklogs': int.parse(_maxBacklogsController.text.trim()),
        'allowedBranches': _selectedBranches.toList(),
        'deadline': _deadline.toIso8601String(),
        if (_selectedRecruiterId != null && _selectedRecruiterId!.isNotEmpty)
          'recruiterId': _selectedRecruiterId,
      };

      await _adminService.createDrive(driveData);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Drive created successfully!'), backgroundColor: Colors.green),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.toString()), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text('Post New Placement Drive'),
        backgroundColor: const Color(0xFF1E293B),
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Card(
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
                      const Text(
                        'Drive Details',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _companyController,
                        decoration: const InputDecoration(labelText: 'Company Name *', border: OutlineInputBorder()),
                        validator: (v) => (v == null || v.trim().isEmpty) ? 'Company name is required' : null,
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _roleController,
                        decoration: const InputDecoration(labelText: 'Job Role *', border: OutlineInputBorder()),
                        validator: (v) => (v == null || v.trim().isEmpty) ? 'Job role is required' : null,
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _descriptionController,
                        maxLines: 3,
                        decoration: const InputDecoration(
                          labelText: 'Job Description *',
                          hintText: 'Responsibilities, tech stack, hiring process…',
                          border: OutlineInputBorder(),
                        ),
                        validator: (v) => (v == null || v.trim().isEmpty) ? 'Description is required' : null,
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _locationController,
                        decoration: const InputDecoration(
                          labelText: 'Location',
                          hintText: 'e.g. Bengaluru / Hybrid',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _packageController,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(labelText: 'Package (LPA) *', border: OutlineInputBorder()),
                        validator: (v) {
                          if (v == null || v.isEmpty) return 'Package is required';
                          if (double.tryParse(v) == null) return 'Enter a valid number';
                          return null;
                        },
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 14),

              Card(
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
                      const Text(
                        'Eligibility Criteria',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _minCgpaController,
                              keyboardType: const TextInputType.numberWithOptions(decimal: true),
                              decoration: const InputDecoration(labelText: 'Min CGPA (0-10)', border: OutlineInputBorder()),
                              validator: (v) {
                                final n = double.tryParse(v ?? '');
                                if (n == null || n < 0 || n > 10) return '0 to 10';
                                return null;
                              },
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: TextFormField(
                              controller: _maxBacklogsController,
                              keyboardType: TextInputType.number,
                              decoration: const InputDecoration(labelText: 'Max Backlogs', border: OutlineInputBorder()),
                              validator: (v) {
                                final n = int.tryParse(v ?? '');
                                if (n == null || n < 0) return '0 or more';
                                return null;
                              },
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      const Text('Allowed Branches', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        children: _branches.map((b) {
                          final sel = _selectedBranches.contains(b);
                          return FilterChip(
                            label: Text(b),
                            selected: sel,
                            onSelected: (val) {
                              setState(() {
                                if (val) {
                                  _selectedBranches.add(b);
                                } else {
                                  _selectedBranches.remove(b);
                                }
                              });
                            },
                          );
                        }).toList(),
                      ),
                      const SizedBox(height: 14),
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Application Deadline', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                        subtitle: Text('${_deadline.toLocal()}'.split(' ')[0]),
                        trailing: const Icon(Icons.calendar_today),
                        onTap: () async {
                          final d = await showDatePicker(
                            context: context,
                            initialDate: _deadline,
                            firstDate: DateTime.now().add(const Duration(days: 1)),
                            lastDate: DateTime.now().add(const Duration(days: 365)),
                          );
                          if (d != null) setState(() => _deadline = d);
                        },
                      ),
                      const SizedBox(height: 10),
                      DropdownButtonFormField<String>(
                        initialValue: _selectedRecruiterId,
                        decoration: const InputDecoration(
                          labelText: 'Assign Recruiter (optional)',
                          border: OutlineInputBorder(),
                        ),
                        items: [
                          const DropdownMenuItem(value: null, child: Text('No assigned recruiter')),
                          ...widget.recruiters.map((r) => DropdownMenuItem(
                                value: r.id,
                                child: Text('${r.name} (${r.company ?? "Recruiter"})'),
                              )),
                        ],
                        onChanged: (val) => setState(() => _selectedRecruiterId = val),
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 20),

              ElevatedButton(
                onPressed: _submitting ? null : _submit,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1E293B),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: _submitting
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Text('Publish Placement Drive', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}
