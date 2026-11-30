import { StyleSheet, Text, View } from 'react-native';

// Tạm thời: màn hình Chính thật làm ở F2.
export default function Index() {
  return (
    <View style={styles.container}>
      <Text>Dữ liệu đã sẵn sàng</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
