import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  SheetScrollView,
  useSheet,
  useSheets,
} from '@asaddevworld/sheet-stack';
import { colors } from './theme';
import { Button, SheetBody, Stepper } from './ui';

const CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Istanbul',
  'Cairo',
  'Kuala Lumpur',
  'Jakarta',
  'Dubai',
  'Riyadh',
  'Casablanca',
  'London',
  'Toronto',
  'Sydney',
  'Dhaka',
  'Amman',
  'Doha',
  'Muscat',
  'Tashkent',
  'Sarajevo',
  'Nairobi',
];

function Card({
  title,
  body,
  onPress,
}: {
  title: string;
  body: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardBody}>{body}</Text>
    </Pressable>
  );
}

export function Home() {
  const sheets = useSheets();
  const insets = useSafeAreaInsets();
  const [scale, setScale] = useState(0.94);
  const [offset, setOffset] = useState(12);
  const [backdrop, setBackdrop] = useState(0.4);

  const openBasics = () => {
    sheets.push({
      snapPoints: ['45%', '92%'],
      render: () => (
        <SheetScrollView contentContainerStyle={styles.listContent}>
          <SheetBody
            title="Pick a city"
            subtitle="Drag up for the full list, drag down to close."
          />
          {CITIES.map((city) => (
            <Pressable
              key={city}
              style={styles.row}
              onPress={() => sheets.pop()}
            >
              <Text style={styles.rowText}>{city}</Text>
            </Pressable>
          ))}
        </SheetScrollView>
      ),
    });
  };

  const openStack = () => {
    sheets.push({
      render: ({ dismiss }) => (
        <SheetBody
          title="Delete 3 photos?"
          subtitle="They will be moved to Recently Deleted."
        >
          <Button label="Delete" variant="danger" onPress={openConfirm} />
          <Button label="Cancel" variant="secondary" onPress={dismiss} />
        </SheetBody>
      ),
    });
  };

  const openConfirm = () => {
    sheets.push({
      render: ({ dismiss }) => (
        <SheetBody
          title="Are you sure?"
          subtitle="This is the second sheet in the stack."
        >
          <Button label="Yes, delete" variant="danger" onPress={openDone} />
          <Button label="Go back" variant="secondary" onPress={dismiss} />
        </SheetBody>
      ),
    });
  };

  const openDone = () => {
    sheets.push({
      backdropOpacity: 0.55,
      render: () => (
        <SheetBody
          title="Deleted"
          subtitle="Third sheet. Close all returns to the app in one go."
        >
          <Button label="Close all" onPress={() => sheets.popAll()} />
        </SheetBody>
      ),
    });
  };

  const openForm = () => {
    sheets.push({
      dismissible: false,
      snapPoints: ['auto'],
      render: () => <FormSheet />,
    });
  };

  const openPlayground = () => {
    const opts = {
      stackScale: scale,
      stackOffset: offset,
      backdropOpacity: backdrop,
    };
    sheets.push({
      ...opts,
      snapPoints: ['55%'],
      render: ({ dismiss }) => (
        <SheetBody
          title="Playground"
          subtitle={`scale ${scale}, offset ${offset}, backdrop ${backdrop}`}
        >
          <Button
            label="Open another"
            onPress={() =>
              sheets.push({
                ...opts,
                render: ({ dismiss: dismissInner }) => (
                  <SheetBody
                    title="Second sheet"
                    subtitle="Notice the first one scales and lifts."
                  >
                    <Button
                      label="And a third"
                      onPress={() =>
                        sheets.push({
                          ...opts,
                          render: () => (
                            <SheetBody
                              title="Third sheet"
                              subtitle="Deeper sheets fade away."
                            >
                              <Button
                                label="Close all"
                                onPress={() => sheets.popAll()}
                              />
                            </SheetBody>
                          ),
                        })
                      }
                    />
                    <Button
                      label="Back"
                      variant="secondary"
                      onPress={dismissInner}
                    />
                  </SheetBody>
                ),
              })
            }
          />
          <Button label="Close" variant="secondary" onPress={dismiss} />
        </SheetBody>
      ),
    });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Text style={styles.heading}>rn-sheet-stack</Text>
      <Text style={styles.sub}>
        One provider, one hook. Open sheets: {sheets.stack.length}
      </Text>
      <Card
        title="Basics"
        body="Two snap points and a scrollable list that hands the drag back to the sheet."
        onPress={openBasics}
      />
      <Card
        title="Stack"
        body="Action, confirm, done. Three sheets stacked like cards."
        onPress={openStack}
      />
      <Card
        title="Form"
        body="Keyboard-aware, not dismissible until submitted."
        onPress={openForm}
      />
      <Card
        title="Playground"
        body="Tune the stack animation, then open three sheets."
        onPress={openPlayground}
      />
      <View style={styles.controls}>
        <Stepper
          label="Stack scale"
          value={scale}
          step={0.02}
          min={0.8}
          max={1}
          onChange={setScale}
        />
        <Stepper
          label="Stack offset"
          value={offset}
          step={4}
          min={0}
          max={48}
          onChange={setOffset}
        />
        <Stepper
          label="Backdrop"
          value={backdrop}
          step={0.1}
          min={0}
          max={0.9}
          onChange={setBackdrop}
        />
      </View>
    </ScrollView>
  );
}

function FormSheet() {
  const { dismiss } = useSheet();
  const [name, setName] = useState('');
  return (
    <SheetBody
      title="Your name"
      subtitle="This sheet cannot be dragged away. The keyboard lifts it."
    >
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Type here"
        placeholderTextColor={colors.sheetMuted}
        style={styles.input}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={dismiss}
      />
      <Button
        label={name ? `Continue as ${name}` : 'Continue'}
        onPress={dismiss}
      />
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 20, gap: 12 },
  heading: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  sub: { fontSize: 15, color: colors.muted, marginBottom: 8 },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
  },
  cardPressed: { opacity: 0.85 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  cardBody: { fontSize: 14, color: colors.muted, marginTop: 4, lineHeight: 20 },
  controls: {
    marginTop: 8,
    backgroundColor: colors.sheet,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  listContent: { paddingBottom: 24 },
  row: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  rowText: { fontSize: 17, color: colors.sheetText },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.sheetText,
    marginTop: 8,
  },
});
