import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { DeleteAccountDialog, ProfileField, useAccount } from '@/features/account';
import { captureError } from '@/lib/log';
import {
  useSetEmailMarketingMutation,
  useUpdateCustomerMutation,
} from '@/store/api/customer-account.api';
import { Colors } from '@/theme';

const PROMO_CONSENT =
  'I agree to receive promotional e-mail communications for products, services, and offers.';

/**
 * Production's Edit Profile, with two deliberate departures:
 *
 * - Email is read-only. It is the identity the passwordless sign-in is keyed to, so letting it
 *   be edited here would offer a change we cannot make.
 * - No Security section. Production has a password field and a Change Password link; new
 *   customer accounts have no password at all, so there is nothing to show or change.
 */
export default function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const { firstName, lastName, email, acceptsMarketing } = useAccount();
  const [updateCustomer, { isLoading }] = useUpdateCustomerMutation();
  const [setEmailMarketing] = useSetEmailMarketingMutation();

  const [first, setFirst] = useState(firstName);
  const [last, setLast] = useState(lastName);
  const [promoConsent, setPromoConsent] = useState(acceptsMarketing);
  const [deleteVisible, setDeleteVisible] = useState(false);

  // The customer query can resolve after this screen mounts, so seed the inputs when it lands
  // rather than leaving them stuck on the empty initial value.
  useEffect(() => setFirst(firstName), [firstName]);
  useEffect(() => setLast(lastName), [lastName]);
  useEffect(() => setPromoConsent(acceptsMarketing), [acceptsMarketing]);

  const isDirty = first.trim() !== firstName || last.trim() !== lastName;
  const canSave = isDirty && !isLoading;

  /**
   * Applied immediately rather than on Update Profile: it is a consent change, not a form
   * edit, and production's toggle behaves the same way. Reverted on failure so the switch
   * never shows a state Shopify did not accept.
   */
  async function toggleMarketing(next: boolean) {
    setPromoConsent(next);
    try {
      await setEmailMarketing(next).unwrap();
    } catch (error) {
      setPromoConsent(!next);
      captureError(error, { scope: 'email-marketing-consent' });
    }
  }

  /**
   * The single seam for account deletion, and deliberately not wired to anything that would
   * report success. Shopify exposes no customer-delete mutation in the Customer Account API,
   * so this has to reach our own backend; until it does, the dialog must not imply the
   * account is gone.
   */
  function requestAccountDeletion() {
    setDeleteVisible(false);
    captureError(new Error('Account deletion is not implemented'), {
      scope: 'account-delete-request',
    });
  }

  async function save() {
    try {
      await updateCustomer({ firstName: first.trim(), lastName: last.trim() }).unwrap();
      router.back();
    } catch (error) {
      captureError(error, { scope: 'customer-update' });
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center px-[12px] py-[8px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/account'))}
            className="h-[40px] w-[40px] items-center justify-center active:opacity-60"
          >
            <Ionicons name="chevron-back" size={24} color={Colors.ink} />
          </Pressable>
          <Text className="flex-1 text-center text-lg font-sans-semibold text-ink">
            Edit Profile
          </Text>
          <View className="h-[40px] w-[40px]" />
        </View>

        <ScrollView
          contentContainerClassName="px-[16px] pb-[24px]"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text className="py-[16px] text-2xl font-sans-bold text-ink">Information</Text>

          <View className="gap-[16px]">
            <ProfileField
              icon="person-outline"
              label="First Name"
              value={first}
              onChangeText={setFirst}
              autoCapitalize="words"
              autoComplete="given-name"
            />
            <ProfileField
              label="Last Name"
              value={last}
              onChangeText={setLast}
              autoCapitalize="words"
              autoComplete="family-name"
            />
            {/* Production has a Mobile Number field here. Omitted rather than shown locked:
                the Customer Account API has no phone mutation at all, so it could never be
                anything but read-only. See customer-update.query.ts. */}
            <ProfileField icon="mail-outline" label="Email" value={email ?? ''} editable={false} />
          </View>

          <View className="mt-[20px] flex-row items-center gap-[12px] rounded-[8px] bg-surface p-[16px]">
            <Text className="flex-1 text-base leading-[22px] text-ink">{PROMO_CONSENT}</Text>
            <Switch
              value={promoConsent}
              onValueChange={toggleMarketing}
              trackColor={{ true: Colors.brand, false: Colors.control }}
            />
          </View>
        </ScrollView>

        <View
          className="border-t border-line px-[16px] pt-[12px]"
          style={{ paddingBottom: insets.bottom || 12 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Update Profile"
            accessibilityState={{ disabled: !canSave }}
            disabled={!canSave}
            onPress={save}
            className={`h-[52px] items-center justify-center rounded-[8px] ${
              canSave ? 'bg-brand active:opacity-80' : 'bg-surface'
            }`}
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text
                className={`text-base font-sans-semibold ${canSave ? 'text-white' : 'text-muted'}`}
              >
                Update Profile
              </Text>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="I want to delete my account"
            onPress={() => setDeleteVisible(true)}
            className="mt-[8px] flex-row items-center justify-center gap-[8px] py-[12px] active:opacity-60"
          >
            <Ionicons name="trash-outline" size={20} color={Colors.logout} />
            <Text className="text-base text-logout">I want to delete my account</Text>
          </Pressable>
        </View>
      </View>

      <DeleteAccountDialog
        visible={deleteVisible}
        onCancel={() => setDeleteVisible(false)}
        onConfirm={requestAccountDeletion}
      />
    </>
  );
}
