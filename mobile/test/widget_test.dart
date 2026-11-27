import 'package:flutter_test/flutter_test.dart';
import 'package:placement_mobile/main.dart';

void main() {
  testWidgets('App loads successfully smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const PlacementPortalApp());
    expect(find.byType(PlacementPortalApp), findsOneWidget);
  });
}
