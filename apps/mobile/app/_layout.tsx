import { Stack } from "expo-router";
export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#101110" },
        headerTintColor: "#b8f64a",
        title: "BarberGo",
      }}
    />
  );
}
