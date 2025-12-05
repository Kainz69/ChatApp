import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { launchImageLibrary } from "react-native-image-picker";
import {
  addDoc,
  auth,
  messagesCollection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  signOut,
} from "../firebase";

type MessageType = {
  id: string;
  text?: string;
  imageUrl?: string;
  user: string;
  createdAt: any;
};

export default function ChatScreen() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [sending, setSending] = useState(false);
  const userEmail = auth.currentUser?.email;

  // 1. Load data Offline saat aplikasi dibuka
  useEffect(() => {
    const loadLocal = async () => {
      try {
        const localData = await AsyncStorage.getItem("chat_history");
        if (localData) {
          setMessages(JSON.parse(localData));
        }
      } catch (e) {
        console.log("Gagal load local storage");
      }
    };
    loadLocal();
  }, []);

  // 2. Realtime Listener Firebase & Simpan ke Local Storage
  useEffect(() => {
    const q = query(messagesCollection, orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const list: MessageType[] = [];
      snapshot.forEach((doc) => {
        list.push({
          id: doc.id,
          ...(doc.data() as any),
        });
      });
      setMessages(list);
      // Simpan ke storage HP untuk offline mode
      AsyncStorage.setItem("chat_history", JSON.stringify(list));
    });
    return () => unsub();
  }, []);

  const handleLogout = () => {
    signOut(auth).catch((err) => Alert.alert("Error", err.message));
  };

  const sendMessage = async () => {
    if (!message.trim()) return;
    try {
      await addDoc(messagesCollection, {
        text: message,
        user: userEmail,
        createdAt: serverTimestamp(),
      });
      setMessage("");
    } catch (err) {
      Alert.alert("Gagal Kirim", "Cek koneksi internet");
    }
  };

  // 3. Logika Upload Gambar (Convert ke Base64 -> Firestore)
  const sendImage = async () => {
    const result = await launchImageLibrary({
      mediaType: "photo",
      quality: 0.5, // Kualitas diturunkan agar file kecil
      maxWidth: 500, // Ukuran diperkecil agar muat di Firestore
      maxHeight: 500,
      includeBase64: true,
    });

    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert("Error", result.errorMessage);
      return;
    }

    if (result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      // Format base64 untuk ditampilkan di Image Component
      const base64Img = `data:${asset.type};base64,${asset.base64}`;

      setSending(true);
      try {
        // Simpan string base64 langsung ke database (pengganti storage)
        await addDoc(messagesCollection, {
          imageUrl: base64Img,
          user: userEmail,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        Alert.alert("Gagal", "Gambar terlalu besar/koneksi buruk");
      } finally {
        setSending(false);
      }
    }
  };

  const renderItem = ({ item }: { item: MessageType }) => {
    const isMyMsg = item.user === userEmail;
    return (
      <View style={[styles.msgBox, isMyMsg ? styles.myMsg : styles.otherMsg]}>
        <Text style={styles.sender}>{item.user}</Text>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={{ width: 150, height: 150, borderRadius: 10 }}
          />
        ) : (
          <Text style={{ color: "#000" }}>{item.text}</Text>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#f5f5f5" }}>
      <View style={styles.header}>
        <Text style={{ fontWeight: "bold" }}>User: {userEmail}</Text>
        <Button title="Keluar" onPress={handleLogout} color="red" />
      </View>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 10 }}
      />

      <View style={styles.inputArea}>
        <TouchableOpacity onPress={sendImage} style={styles.camBtn}>
          <Text style={{ fontSize: 24 }}>📷</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder="Ketik pesan..."
          value={message}
          onChangeText={setMessage}
        />

        {sending ? (
          <ActivityIndicator size="small" color="blue" />
        ) : (
          <Button title="Kirim" onPress={sendMessage} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#fff",
    elevation: 2,
  },
  msgBox: {
    padding: 10,
    marginVertical: 5,
    borderRadius: 10,
    maxWidth: "75%",
  },
  myMsg: {
    backgroundColor: "#DCF8C6",
    alignSelf: "flex-end",
  },
  otherMsg: {
    backgroundColor: "#fff",
    alignSelf: "flex-start",
  },
  sender: {
    fontSize: 10,
    color: "#555",
    marginBottom: 2,
    fontStyle: "italic",
  },
  inputArea: {
    flexDirection: "row",
    padding: 10,
    backgroundColor: "#fff",
    alignItems: "center",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    paddingHorizontal: 15,
    height: 40,
    marginHorizontal: 10,
  },
  camBtn: { padding: 5 },
});
