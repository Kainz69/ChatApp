import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Daftarkan halaman-halaman kita disini */}
      <Stack.Screen name="index" />
      <Stack.Screen name="register" />
      <Stack.Screen name="chat" />

      {/* Pastikan TIDAK ADA baris yang memanggil "(tabs)" disini */}
    </Stack>
  );
}
