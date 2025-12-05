import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { MediaTypeOptions } from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform, // PENTING: Untuk fitur popup gambar fullscreen
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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

  // STATE BARU: Untuk menyimpan URL gambar yang sedang di-klik user
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const flatListRef = useRef<FlatList>(null);
  const router = useRouter();

  const currentUser = auth.currentUser;
  const userName = currentUser?.displayName || currentUser?.email || "User";

  useEffect(() => {
    if (!currentUser) router.replace("/");
  }, [currentUser]);

  useEffect(() => {
    const loadLocal = async () => {
      try {
        const localData = await AsyncStorage.getItem("chat_history");
        if (localData) setMessages(JSON.parse(localData));
      } catch (e) {
        console.log("Error loading storage");
      }
    };
    loadLocal();
  }, []);

  useEffect(() => {
    const q = query(messagesCollection, orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const list: MessageType[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...(doc.data() as any) });
      });
      setMessages(list);
      AsyncStorage.setItem("chat_history", JSON.stringify(list));

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 500);
    });
    return () => unsub();
  }, []);

  const handleLogout = () => {
    Alert.alert("Logout", "Yakin ingin keluar?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: () => {
          signOut(auth)
            .then(() => router.replace("/"))
            .catch((err) => Alert.alert("Error", err.message));
        },
      },
    ]);
  };

  const sendMessage = async () => {
    if (!message.trim()) return;
    const tempMsg = message;
    setMessage("");
    try {
      await addDoc(messagesCollection, {
        text: tempMsg,
        user: userName,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      Alert.alert("Gagal", "Cek koneksi internet");
      setMessage(tempMsg);
    }
  };

  const sendImage = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Izin Ditolak", "Kamu harus mengizinkan akses galeri!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setSending(true);
      const asset = result.assets[0];
      const base64Img = `data:image/jpeg;base64,${asset.base64}`;

      try {
        await addDoc(messagesCollection, {
          imageUrl: base64Img,
          user: userName,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        Alert.alert("Error", "Gambar gagal dikirim");
      } finally {
        setSending(false);
      }
    }
  };

  const renderItem = ({ item }: { item: MessageType }) => {
    const isMyMsg = item.user === userName;

    return (
      <View
        style={[
          styles.msgContainer,
          isMyMsg ? styles.myMsgContainer : styles.otherMsgContainer,
        ]}
      >
        {!isMyMsg && <Text style={styles.senderName}>{item.user}</Text>}

        <View
          style={[
            styles.msgBox,
            isMyMsg ? styles.myMsgBox : styles.otherMsgBox,
          ]}
        >
          {item.imageUrl ? (
            // LOGIKA KLIK GAMBAR: Jika diklik, simpan URL ke state 'selectedImage'
            <TouchableOpacity
              onPress={() => setSelectedImage(item.imageUrl || null)}
            >
              <Image
                source={{ uri: item.imageUrl }}
                style={styles.imageMessage}
              />
            </TouchableOpacity>
          ) : (
            <Text
              style={[
                styles.msgText,
                isMyMsg ? styles.myMsgText : styles.otherMsgText,
              ]}
            >
              {item.text}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#E5E5E5" }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {userName?.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.headerTitle}>Grup Chat</Text>
              <Text style={styles.headerSubtitle}>
                Login sebagai: {userName}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
          </TouchableOpacity>
        </View>

        {/* CHAT LIST */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 15, paddingBottom: 20 }}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
        />

        {/* INPUT AREA */}
        <View style={styles.inputArea}>
          <TouchableOpacity
            onPress={sendImage}
            style={styles.attachBtn}
            disabled={sending}
          >
            {sending ? (
              <ActivityIndicator color="#4A90E2" />
            ) : (
              <Ionicons name="camera" size={26} color="#4A90E2" />
            )}
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder={`Ketik pesan sebagai ${userName}...`}
            value={message}
            onChangeText={setMessage}
            multiline
            placeholderTextColor="#888"
          />

          <TouchableOpacity onPress={sendMessage} style={styles.sendBtn}>
            <Ionicons
              name="send"
              size={20}
              color="white"
              style={{ marginLeft: 2 }}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* --- FITUR PREVIEW GAMBAR (MODAL) --- */}
      {/* Modal ini hanya muncul jika selectedImage TIDAK null */}
      <Modal
        visible={selectedImage !== null}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalContainer}>
          <StatusBar hidden />

          {/* Tombol Tutup (X) */}
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => setSelectedImage(null)}
          >
            <Ionicons name="close-circle" size={40} color="white" />
          </TouchableOpacity>

          {/* Gambar Fullscreen */}
          {selectedImage && (
            <Image
              source={{ uri: selectedImage }}
              style={styles.fullImage}
              resizeMode="contain" // Agar gambar tidak terpotong
            />
          )}
        </View>
      </Modal>
      {/* ------------------------------------- */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // HEADER STYLES
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    paddingTop: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#4A90E2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  avatarText: { color: "white", fontWeight: "bold", fontSize: 18 },
  headerTitle: { fontSize: 16, fontWeight: "bold", color: "#333" },
  headerSubtitle: { fontSize: 12, color: "#888" },
  logoutBtn: { padding: 5 },

  // MESSAGE STYLES
  msgContainer: { marginVertical: 5, maxWidth: "80%" },
  myMsgContainer: { alignSelf: "flex-end", alignItems: "flex-end" },
  otherMsgContainer: { alignSelf: "flex-start", alignItems: "flex-start" },
  senderName: { fontSize: 10, color: "#888", marginBottom: 2, marginLeft: 5 },
  msgBox: { padding: 12, borderRadius: 16, minWidth: 50 },
  myMsgBox: { backgroundColor: "#4A90E2", borderBottomRightRadius: 2 },
  otherMsgBox: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 2,
    borderWidth: 1,
    borderColor: "#EEE",
  },
  msgText: { fontSize: 15 },
  myMsgText: { color: "#FFF" },
  otherMsgText: { color: "#333" },
  imageMessage: { width: 200, height: 200, borderRadius: 10 },

  // INPUT AREA STYLES
  inputArea: {
    flexDirection: "row",
    padding: 10,
    backgroundColor: "#fff",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#EEE",
  },
  input: {
    flex: 1,
    backgroundColor: "#F0F2F5",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginHorizontal: 10,
    fontSize: 15,
    maxHeight: 100,
    color: "#000",
  },
  attachBtn: { padding: 5 },
  sendBtn: {
    backgroundColor: "#4A90E2",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },

  // STYLES BARU UNTUK PREVIEW GAMBAR
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)", // Background hitam transparan
    justifyContent: "center",
    alignItems: "center",
  },
  fullImage: {
    width: "100%",
    height: "80%", // Biar tidak terlalu mepet atas bawah
  },
  closeBtn: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
});
