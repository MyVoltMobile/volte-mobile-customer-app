import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import {
  AccessibilityInfo, ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View, useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  askVolt, AskVoltError, MAX_QUESTION, privateAnswer, privateInput, safeActionHref, STORE_URL,
  type Action, type Answer, type EsimContext, type Turn,
} from '@/lib/ask-volt/client';

const MAGENTA = '#B21868';
const palettes = {
  light: { bg: '#F5F5F7', panel: '#FFFFFF', subtle: '#F1F1F4', ink: '#17171B', muted: '#60616D', border: '#E1E1E7', accent: MAGENTA, tint: '#F9E7F0' },
  dark: { bg: '#111116', panel: '#1D1D24', subtle: '#292932', ink: '#F8F8FA', muted: '#B8B8C3', border: '#35353E', accent: '#F298C8', tint: '#382233' },
};
type Palette = typeof palettes.light;
type Message = { id: number; role: 'user' | 'assistant'; content: string; actions?: Action[]; mode?: Answer['mode']; contextEligible?: boolean };
const prompts = [
  { icon: { ios: 'airplane', android: 'flight', web: 'flight' }, label: 'Travel eSIM', question: 'Do you offer unlimited travel data to Africa?' },
  { icon: { ios: 'iphone', android: 'smartphone', web: 'smartphone' }, label: 'Phones & devices', question: 'Which smartphones are available for financing?' },
  { icon: { ios: 'tv', android: 'tv', web: 'tv' }, label: 'IPTV packages', question: 'What IPTV packages are available and how much do they cost?' },
] as const;
const sourceLabel = { ai: 'AI answer · public information', 'live-esim': 'Live eSIM catalogue', catalogue: 'Catalogue search · AI unavailable', safe: '' };
export default function AskVoltScreen() {
  const router = useRouter();
  const dark = useColorScheme() === 'dark';
  const p = dark ? palettes.dark : palettes.light;
  const styles = useMemo(() => makeStyles(p), [p]);
  const scroll = useRef<ScrollView>(null);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const request = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  const messageId = useRef(0);
  const esimContext = useRef<EsimContext | undefined>(undefined);
  const localCooldown = useRef(0);

  const reset = useCallback(() => {
    sequence.current++;
    request.current?.abort();
    request.current = null;
    esimContext.current = undefined;
    setLoading(false);
    setMessages([]);
    setQuery('');
    setNotice('');
  }, []);
  useFocusEffect(useCallback(() => {
    // Hidden tab routes remain mounted; keep the conversation in memory only while visibly in use.
    return reset;
  }, [reset]));
  useEffect(() => {
    if (!cooldownUntil) return;
    const timer = setTimeout(() => setCooldownUntil(0), Math.max(0, cooldownUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [cooldownUntil]);
  useEffect(() => () => { sequence.current++; request.current?.abort(); }, []);

  const append = (message: Omit<Message, 'id'>) => {
    const entry = { ...message, id: ++messageId.current };
    setMessages(previous => [...previous.slice(-29), entry]);
  };
  const showReply = (a: Answer) => {
    append({ role: 'assistant', content: a.answer, actions: a.results, mode: a.mode, contextEligible: a.mode !== 'safe' });
    AccessibilityInfo.announceForAccessibility('Ask Volt has replied.');
  };
  async function send(input = query) {
    const cleaned = input.trim();
    if (!cleaned || cleaned.length > MAX_QUESTION || request.current || Date.now() < localCooldown.current) return;
    setQuery('');
    setNotice('');
    if (privateInput(cleaned)) {
      esimContext.current = undefined;
      showReply(privateAnswer);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    const id = ++sequence.current;
    const history: Turn[] = messages.filter(m => m.contextEligible !== false).slice(-6).map(m => ({role:m.role,content:m.content}));
    append({ role: 'user', content: cleaned });
    setLoading(true);
    const timeout = setTimeout(() => controller.abort(), 38_000);
    try {
      const a = await askVolt(cleaned, history, esimContext.current, controller.signal);
      if (id !== sequence.current) return;
      esimContext.current = a.esimContext;
      showReply(a);
    } catch (e) {
      if (id !== sequence.current) return;
      if (e instanceof AskVoltError && e.reason === 'rate-limit') {
        localCooldown.current = Date.now() + 60_000;
        setCooldownUntil(localCooldown.current);
        setNotice('Please wait about one minute before sending another question.');
      } else {
        setNotice('Ask Volt is temporarily unavailable. Please try again, browse the store or contact support.');
      }
      setQuery(cleaned);
    } finally {
      clearTimeout(timeout);
      if (id === sequence.current) { setLoading(false); request.current = null; }
    }
  }

  async function openAction(href: string) {
    if (!safeActionHref(href)) return;
    setNotice('');
    if (href === '/account') { router.navigate('/more'); return; }
    if (href === '/support') { router.navigate('/support'); return; }
    try { await Linking.openURL(STORE_URL + href); }
    catch { setNotice('Unable to open this page. Please try again or contact support.'); }
  }
  function goBack() { if (router.canGoBack()) router.back(); else router.navigate('/home'); }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={4} onPress={goBack} style={styles.circle}>
          <SymbolView name={{ios:'chevron.left',android:'arrow_back',web:'arrow_back'}} tintColor={p.ink} size={22} />
        </Pressable>
        <View style={styles.headerTitle}>
          <View style={styles.logoSmall}>
            <SymbolView name={{ios:'sparkle',android:'auto_awesome',web:'auto_awesome'}} size={17} tintColor="#FFFFFF" />
          </View>
          <View><Text style={styles.title} accessibilityRole="header">Ask Volt</Text><Text style={styles.subtitle}>Shopping & support</Text></View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Search app sections" onPress={() => router.navigate('/search')} style={styles.circle}>
          <SymbolView name={{ios:'magnifyingglass',android:'search',web:'search'}} size={21} tintColor={p.ink}/>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Start a new conversation" onPress={reset} disabled={!messages.length && !loading} style={[styles.circle, (!messages.length && !loading) && {opacity:0.38}]}>
          <SymbolView name={{ios:'square.and.pencil',android:'edit_square',web:'edit_square'}} size={20} tintColor={p.ink}/>
        </Pressable>
      </View>
      {Platform.OS === 'web' ? (
        <View style={styles.webNotice}>
          <Text style={styles.welcomeTitle}>Ask Volt online</Text>
          <Text style={styles.welcomeText}>Use the live assistant on our website.</Text>
          <Pressable accessibilityRole="button" style={styles.primary} onPress={() => void openAction('/support')}><Text style={styles.primaryText}>Open VoLTE Mobile</Text></Pressable>
        </View>
      ) : (
        <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView ref={scroll} style={styles.body} contentContainerStyle={styles.conversation} keyboardShouldPersistTaps="handled" onContentSizeChange={() => { if (messages.length || loading || notice) scroll.current?.scrollToEnd({animated: false}); }}>
            {!messages.length && !loading ? (
              <View style={styles.welcome}>
                <View style={styles.logoLarge}>
                  <SymbolView name={{ios:'sparkles',android:'auto_awesome',web:'auto_awesome'}} size={36} tintColor="#FFFFFF"/>
                </View>
                <Text accessibilityRole="header" style={styles.welcomeTitle}>Hi, I’m Volt.</Text>
                <Text style={styles.welcomeText}>Ask about phones, travel data, IPTV, financing or offers. I’ll check the available VoLTE Mobile information.</Text>
                <View style={styles.promptGroup}>
                  {prompts.map(item => (
                    <Pressable accessibilityRole="button" accessibilityLabel={item.question} key={item.label} onPress={() => void send(item.question)} style={({pressed}) => [styles.prompt,pressed && styles.pressed,!!cooldownUntil && {opacity:0.5}]} disabled={!!cooldownUntil}>
                      <View style={styles.promptIcon}><SymbolView name={item.icon} size={22} tintColor={p.accent}/></View>
                      <Text style={styles.promptText}>{item.label}</Text>
                      <SymbolView name={{ios:'chevron.right',android:'chevron_right',web:'chevron_right'}} size={19} tintColor={p.muted}/>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : messages.map(message => (
              <View key={message.id} style={[styles.message, message.role === 'user' ? styles.userMessage : styles.voltMessage]}>
                {message.role === 'assistant' && <Text style={styles.speaker}>Ask Volt</Text>}
                <Text selectable style={[styles.messageText, message.role === 'user' && styles.userText]}>{message.content}</Text>
                {message.mode && sourceLabel[message.mode] ? <Text style={styles.source}>{sourceLabel[message.mode]}</Text> : null}
                {message.actions?.length ? (
                  <View style={styles.actions}>
                    {message.actions.map((a, i) => (
                      <Pressable key={a.href + i} accessibilityRole="button" accessibilityLabel={a.title + (a.detail ? ', ' + a.detail : '')} onPress={() => void openAction(a.href)} style={({pressed}) => [styles.action,pressed && styles.pressed]}>
                        <View style={styles.actionText}><Text style={styles.actionTitle}>{a.title}</Text>{a.detail ? <Text style={styles.actionDetail}>{a.detail}</Text> : null}</View>
                        <SymbolView name={{ios:'chevron.right',android:'chevron_right',web:'chevron_right'}} size={19} tintColor={p.accent}/>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
            {loading && <View style={styles.loading} accessibilityRole="progressbar" accessibilityLabel="Checking VoLTE Mobile information"><ActivityIndicator color={p.accent}/><Text style={styles.subtitle}>Checking VoLTE Mobile information…</Text></View>}
            {notice ? (
              <View style={styles.notice} accessibilityRole="alert">
                <Text style={styles.welcomeText}>{notice}</Text>
                <Pressable accessibilityRole="button" onPress={() => void openAction('/support')}><Text style={styles.link}>Contact support</Text></Pressable>
              </View>
            ) : null}
          </ScrollView>
          <View style={styles.composer}>
            <View style={styles.inputRow}>
              <TextInput accessibilityLabel="Ask about products and services" value={query} onChangeText={setQuery} placeholder="Ask about products or services" placeholderTextColor={p.muted} style={styles.input} editable={!loading && !cooldownUntil} multiline maxLength={MAX_QUESTION} autoCorrect returnKeyType="default" />
              <Pressable accessibilityRole="button" accessibilityLabel="Send message" accessibilityState={{disabled:!query.trim() || loading || !!cooldownUntil}} disabled={!query.trim() || loading || !!cooldownUntil} onPress={() => void send()} style={[styles.send, (!query.trim() || loading || !!cooldownUntil) && styles.sendDisabled]}>
                <SymbolView name={{ios:'arrow.up',android:'arrow_upward',web:'arrow_upward'}} tintColor="#FFFFFF" size={24}/>
              </Pressable>
            </View>
            <Text style={styles.privacy}>AI can make mistakes. Don’t share account or payment details. <Text accessibilityRole="link" onPress={() => void openAction('/privacy')} style={styles.link}>Privacy</Text></Text>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

function makeStyles(p: Palette) {
  return StyleSheet.create({
    safe: {flex:1,backgroundColor:p.bg},
    header: {backgroundColor:p.panel,minHeight:72,paddingHorizontal:12,paddingVertical:9,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:p.border,flexDirection:'row',alignItems:'center',gap:7},
    circle: {width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:p.subtle},
    headerTitle: {flex:1,flexDirection:'row',alignItems:'center',gap:9},
    logoSmall:{width:32,height:32,borderRadius:12,backgroundColor:MAGENTA,alignItems:'center',justifyContent:'center'},
    title:{fontSize:19,fontWeight:'700',color:p.ink,letterSpacing:-0.5},
    subtitle:{fontSize:12,color:p.muted,lineHeight:18},
    body:{flex:1},
    conversation:{flexGrow:1,paddingHorizontal:16,paddingVertical:24,gap:18,maxWidth:660,width:'100%',alignSelf:'center'},
    welcome:{gap:16,alignItems:'center',paddingTop:16},
    logoLarge:{width:78,height:78,borderRadius:28,backgroundColor:MAGENTA,alignItems:'center',justifyContent:'center'},
    welcomeTitle:{color:p.ink,fontSize:34,fontWeight:'700',letterSpacing:-1.4,textAlign:'center'},
    welcomeText:{color:p.muted,fontSize:15,lineHeight:23,textAlign:'center'},
    promptGroup:{width:'100%',gap:10,paddingTop:10},
    prompt:{backgroundColor:p.panel,borderWidth:StyleSheet.hairlineWidth,borderColor:p.border,borderRadius:20,minHeight:70,paddingHorizontal:15,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:13},
    promptIcon:{width:42,height:42,borderRadius:14,backgroundColor:p.tint,alignItems:'center',justifyContent:'center'},
    promptText:{flex:1,color:p.ink,fontWeight:'600',fontSize:16},
    pressed:{opacity:0.72},
    message:{padding:16,gap:9,borderRadius:22,maxWidth:'95%'},
    userMessage:{alignSelf:'flex-end',backgroundColor:MAGENTA,borderBottomRightRadius:6},
    voltMessage:{alignSelf:'flex-start',backgroundColor:p.panel,borderWidth:StyleSheet.hairlineWidth,borderColor:p.border,borderTopLeftRadius:6,width:'95%'},
    speaker:{fontWeight:'700',fontSize:13,color:p.accent},
    messageText:{fontSize:16,lineHeight:24,color:p.ink},
    userText:{color:'#FFFFFF'},
    source:{color:p.muted,fontSize:11,lineHeight:16},
    actions:{gap:8,paddingTop:3},
    action:{minHeight:52,padding:12,backgroundColor:p.subtle,borderRadius:13,flexDirection:'row',alignItems:'center',gap:12},
    actionText:{flex:1,gap:3},
    actionTitle:{color:p.ink,fontSize:14,fontWeight:'600'},
    actionDetail:{color:p.muted,fontSize:12},
    loading:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:12,paddingVertical:10},
    notice:{borderColor:p.border,borderWidth:1,borderRadius:17,backgroundColor:p.panel,padding:16,gap:8,alignItems:'center'},
    composer:{backgroundColor:p.panel,borderTopWidth:StyleSheet.hairlineWidth,borderColor:p.border,paddingHorizontal:16,paddingTop:12,paddingBottom:10,gap:9},
    inputRow:{backgroundColor:p.subtle,borderRadius:23,borderWidth:1,borderColor:p.border,flexDirection:'row',alignItems:'flex-end',padding:5,gap:4},
    input:{flex:1,color:p.ink,fontSize:15,lineHeight:22,minHeight:44,maxHeight:116,paddingVertical:11,paddingHorizontal:12},
    send:{width:44,height:44,borderRadius:22,backgroundColor:MAGENTA,justifyContent:'center',alignItems:'center'},
    sendDisabled:{opacity:0.38},
    privacy:{fontSize:11,color:p.muted,lineHeight:16,textAlign:'center'},
    link:{color:p.accent,fontWeight:'600',textDecorationLine:'underline'},
    webNotice:{flex:1,justifyContent:'center',padding:24,gap:16},
    primary:{backgroundColor:MAGENTA,padding:16,borderRadius:17,alignItems:'center'},
    primaryText:{color:'#FFFFFF',fontWeight:'700',fontSize:15},
  });
}
