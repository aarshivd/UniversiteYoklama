import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, Dimensions, TextInput, Keyboard } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { Search, Check, ChevronDown, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { GlassSheet } from './GlassSheet';
import { useTheme } from '@theme/ThemeContext';

interface SearchablePickerProps<T> {
  label: string;
  placeholder: string;
  searchPlaceholder?: string;
  items: T[];
  selectedId: number | string | null;
  onSelect: (item: T) => void;
  getId: (item: T) => number | string;
  getLabel: (item: T) => string;
  leftIcon?: React.ReactNode;
  disabled?: boolean;
  emptyText?: string;
  error?: string;
}

const { height: SCREEN_H } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_H * 0.7;

export function SearchablePicker<T>({
  label,
  placeholder,
  searchPlaceholder,
  items,
  selectedId,
  onSelect,
  getId,
  getLabel,
  leftIcon,
  disabled = false,
  emptyText,
  error,
}: SearchablePickerProps<T>) {
  const { colors, glass, fontSize: fs, spacing } = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const listRef = useRef<FlashListRef<T>>(null);

  const selectedItem = useMemo(
    () => items.find((item) => getId(item) === selectedId) ?? null,
    [items, selectedId, getId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => getLabel(item).toLowerCase().includes(q));
  }, [items, query, getLabel]);

  const handleOpen = () => {
    if (disabled) return;
    Keyboard.dismiss();
    setQuery('');
    setOpen(true);
  };

  // Modal Android'de unmount etmez; FlashList scroll state korunur.
  // Sheet her açılışta listeyi başa kaydır.
  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  const handleClose = () => {
    setOpen(false);
    setQuery('');
  };

  const handleSelect = (item: T) => {
    onSelect(item);
    handleClose();
  };

  const triggerStyle = {
    ...glass.input,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingLeft: leftIcon ? 44 : 14,
    paddingRight: 14,
    minHeight: 56,
    opacity: disabled ? 0.5 : 1,
    borderColor: error ? colors.status.error.DEFAULT : colors.input.border,
  };

  const searchInputStyle = {
    ...glass.input,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingLeft: 44,
    paddingRight: 14,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  };

  return (
    <View style={{ marginBottom: 16 }}>
      <Text
        style={{
          fontSize: fs.small,
          color: colors.text.tertiary,
          marginBottom: 6,
          marginLeft: 4,
        }}
      >
        {label}
      </Text>

      <Pressable
        onPress={handleOpen}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, expanded: open }}
        style={triggerStyle}
      >
        {leftIcon && (
          <View style={{ position: 'absolute', left: 14, top: 18 }}>
            {leftIcon}
          </View>
        )}

        <Text
          style={{
            flex: 1,
            fontSize: 15,
            lineHeight: 20,
            color: selectedItem ? colors.text.primary : colors.text.placeholder,
            fontWeight: selectedItem ? '500' : '400',
          }}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {selectedItem ? getLabel(selectedItem) : placeholder}
        </Text>

        <ChevronDown size={20} color={colors.text.tertiary} />
      </Pressable>

      {error && (
        <Text style={{ color: colors.status.error.DEFAULT, fontSize: 12, marginTop: 4, marginLeft: 4 }}>
          {error}
        </Text>
      )}

      <GlassSheet visible={open} onClose={handleClose} title={label} height={SHEET_HEIGHT}>
        <View style={{ flex: 1 }}>
          <View style={searchInputStyle}>
            <View style={{ position: 'absolute', left: 14, top: 14 }}>
              <Search size={20} color={colors.text.tertiary} />
            </View>

            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder ?? t('common.search')}
              placeholderTextColor={colors.text.placeholder}
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                flex: 1,
                fontSize: 16,
                color: colors.text.primary,
                paddingVertical: 0,
              }}
            />

            {query.length > 0 && (
              <Pressable
                onPress={() => setQuery('')}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityLabel={t('common.cancel')}
              >
                <X size={18} color={colors.text.tertiary} />
              </Pressable>
            )}
          </View>

          {filtered.length === 0 ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg }}>
              <Text style={{ color: colors.text.tertiary, fontSize: fs.body, textAlign: 'center' }}>
                {emptyText ?? t('common.noResults')}
              </Text>
            </View>
          ) : (
            <FlashList
              ref={listRef}
              data={filtered}
              keyExtractor={(item) => String(getId(item))}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: spacing.lg }}
              extraData={query}
              renderItem={({ item, index }) => {
                const isSelected = getId(item) === selectedId;
                const staggerDelay = Math.min(index, 8) * 28;
                return (
                  <Animated.View entering={FadeInDown.duration(220).delay(staggerDelay)}>
                    <Pressable
                      onPress={() => handleSelect(item)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        paddingVertical: 14,
                        paddingHorizontal: 14,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: isSelected ? colors.input.focusBorder : colors.input.border,
                        backgroundColor: isSelected ? colors.glass.backgroundMedium : 'transparent',
                        marginBottom: 6,
                      }}
                    >
                      {leftIcon && <View>{leftIcon}</View>}
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 15,
                          color: colors.text.primary,
                          fontWeight: isSelected ? '600' : '400',
                        }}
                        numberOfLines={2}
                      >
                        {getLabel(item)}
                      </Text>
                      {isSelected && <Check size={20} color={colors.input.focusBorder} />}
                    </Pressable>
                  </Animated.View>
                );
              }}
            />
          )}
        </View>
      </GlassSheet>
    </View>
  );
}
