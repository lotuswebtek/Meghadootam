import 'package:flutter_test/flutter_test.dart';
import 'package:meghadootam/main.dart';

void main() {
  testWidgets('shows the Meghadootam splash', (WidgetTester tester) async {
    await tester.pumpWidget(const MeghadootamApp());
    expect(find.text('Meghadootam'), findsOneWidget);
    expect(find.text('Powered by Smart Meetup'), findsOneWidget);
  });
}
