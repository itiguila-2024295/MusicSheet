import type { ComponentProps } from 'react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

// Track the caret, including edits near the end of a multiline lyric field.
// A single inset owner avoids combining a spacer with KeyboardAvoidingView.
export function KeyboardFormScrollView(props: ComponentProps<typeof KeyboardAwareScrollView>) {
  return <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" disableScrollOnKeyboardHide {...props} />;
}
