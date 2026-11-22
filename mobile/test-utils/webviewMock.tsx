// WebView renders a web page with native code, which Jest can't run. It becomes a plain View with
// its props kept, so a test can read the HTML it got and call onMessage as if the page had sent it.
import { View } from 'react-native';

type MockProps = { testID?: string; [key: string]: unknown };

export function WebView({ testID, ...props }: MockProps) {
  return <View testID={testID ?? 'WebView'} {...props} />;
}

export default WebView;
