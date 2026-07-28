import { Text } from '@/components/ui/text';

export function AccountSection({ title }: { title: string }) {
  return (
    <Text className="px-[16px] pb-[8px] pt-[24px] text-lg font-sans-bold text-ink">{title}</Text>
  );
}
