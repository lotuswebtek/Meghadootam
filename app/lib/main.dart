import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart';
import 'package:webview_flutter/webview_flutter.dart';

const communityUrl = 'https://meghadootam.vercel.app';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MeghadootamApp());
}

class MeghadootamApp extends StatelessWidget {
  const MeghadootamApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Meghadootam',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF3B4A6B),
          primary: const Color(0xFF3B4A6B),
          secondary: const Color(0xFFD96B43),
          surface: const Color(0xFFF8F6F0),
        ),
        scaffoldBackgroundColor: const Color(0xFFF8F6F0),
        useMaterial3: true,
      ),
      home: const SplashThenCommunity(),
    );
  }
}

class SplashThenCommunity extends StatefulWidget {
  const SplashThenCommunity({super.key});

  @override
  State<SplashThenCommunity> createState() => _SplashThenCommunityState();
}

class _SplashThenCommunityState extends State<SplashThenCommunity> {
  bool _ready = false;

  @override
  void initState() {
    super.initState();
    Future<void>.delayed(const Duration(milliseconds: 1200), () {
      if (mounted) setState(() => _ready = true);
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_ready) return const CommunityWebView();
    return const Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Image(image: AssetImage('assets/brand/splash.png'), width: 220),
            SizedBox(height: 20),
            Text(
              'Meghadootam',
              style: TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.w600,
                color: Color(0xFF3B4A6B),
              ),
            ),
            SizedBox(height: 6),
            Text(
              'Powered by Smart Meetup',
              style: TextStyle(color: Color(0xFF4D5870)),
            ),
          ],
        ),
      ),
    );
  }
}

class CommunityWebView extends StatefulWidget {
  const CommunityWebView({super.key});

  @override
  State<CommunityWebView> createState() => _CommunityWebViewState();
}

class _CommunityWebViewState extends State<CommunityWebView> {
  late final WebViewController _controller;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..loadRequest(Uri.parse(communityUrl));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(child: WebViewWidget(controller: _controller)),
    );
  }
}
