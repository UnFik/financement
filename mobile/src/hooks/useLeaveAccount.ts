import { useNavigation, useRouter } from 'expo-router';

export function useLeaveAccount(): () => void {
  const router = useRouter();
  const pages = useNavigation('/');
  return () => {
    if (pages.canGoBack()) pages.goBack();
    else router.replace('/');
  };
}

export function useBack(): () => void {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
}
