
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
} from 'expo-router/ui';

import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />

      <TabList style={styles.tabList}>
       <TabTrigger name="index" href="/(tabs)" asChild>
          <Pressable style={styles.tab}>
            <Text>Home</Text>
          </Pressable>
        </TabTrigger>

        <TabTrigger name="explore" href="/(tabs)/explore" asChild>
  <Pressable style={styles.tab}>
    <Text>Explore</Text>
  </Pressable>
</TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabList: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 15,
    backgroundColor: '#FFFFFF',
  },
  tab: {
    padding: 12,
  },
});
