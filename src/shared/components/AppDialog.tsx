import { useEffect, useId, type ComponentProps } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { usePathname } from 'expo-router';
import { CircleHelp, TriangleAlert } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { useTheme } from '@/theme/use-theme';
import { stageTokens } from '@/theme/stage-tokens';
import { chooseDialogButton, registerDialogHost, useDialogStore } from './app-dialog-store';

// Mount the dialog inside the topmost native modal, including on iOS.
export function AppModal({ children, visible = true, ...props }: ComponentProps<typeof Modal>) {
  const id = useId();
  useEffect(() => { if (visible) return registerDialogHost(id); }, [id, visible]);
  return <Modal {...props} visible={visible}><KeyboardProvider preload={false}>{children}<DialogHost id={id} /></KeyboardProvider></Modal>;
}

export function DialogHost({ id = 'root' }: { id?: string }) {
  const dialog = useDialogStore((state) => state.queue[0]);
  const owner = useDialogStore((state) => state.hosts.at(-1) ?? 'root');
  const appTheme = useTheme();
  const pathname = usePathname();
  const theme = pathname.startsWith('/stage/') ? stageTokens : appTheme;
  const insets = useSafeAreaInsets();
  if (!dialog || owner !== id) return null;
  const destructive = dialog.buttons.some((button) => button.style === 'destructive');
  const Symbol = destructive ? TriangleAlert : CircleHelp;
  const cancel = () => chooseDialogButton(dialog, dialog.buttons.find((button) => button.style === 'cancel'));
  return <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={cancel}>
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#00000099', paddingHorizontal: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}>
      <View accessibilityViewIsModal onAccessibilityEscape={cancel} importantForAccessibility="yes" style={{ width: '100%', maxWidth: 440, maxHeight: '100%', borderRadius: 24, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surf, padding: 24 }}>
        <ScrollView bounces={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 16 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: theme.accsoft, alignItems: 'center', justifyContent: 'center' }}><Symbol size={23} color={theme.acc} /></View>
          <Text accessibilityRole="header" style={{ fontFamily: 'Newsreader_600SemiBold', fontSize: 25, color: theme.ink }}>{dialog.title}</Text>
          {!!dialog.message && <Text style={{ fontFamily: 'Figtree_400Regular', fontSize: 15, lineHeight: 22, color: theme.mute }}>{dialog.message}</Text>}
          <View style={{ gap: 10, marginTop: 6 }}>
            {dialog.buttons.map((button, index) => {
              const secondary = button.style === 'cancel';
              return <Pressable key={index} accessibilityRole="button" onPress={() => chooseDialogButton(dialog, button)} style={{ minHeight: 48, paddingHorizontal: 16, paddingVertical: 13, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: secondary ? theme.line : theme.acc, backgroundColor: secondary ? theme.surf : theme.acc }}>
                <Text style={{ fontFamily: 'Figtree_600SemiBold', fontSize: 15, textAlign: 'center', color: secondary ? theme.ink : theme.onacc }}>{button.text}</Text>
              </Pressable>;
            })}
          </View>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
