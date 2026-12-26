import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

/** Enough for a full-width portrait, and quick to send on a slow network. */
const SIDE = 900;

const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 };

/** Returns the photo's address on the phone, or null if none was taken. */
export async function pickPhoto(from: "camera" | "library"): Promise<string | null | "denied"> {
  if (from === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return "denied";
  // Choosing from the library needs no permission: the system shows the picker.
  const result =
    from === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const photo = result.assets?.[0];
  if (!photo) return null;

  const image = ImageManipulator.manipulate(photo.uri);
  if (Math.min(photo.width, photo.height) > SIDE) image.resize(photo.width < photo.height ? { width: SIDE } : { height: SIDE });
  const saved = await (await image.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.75 });
  return saved.uri;
}

/** Expo's fetch sends `File` objects; React Native's `{ uri }` parts are refused. */
export async function photoPart(uri: string): Promise<Blob> {
  return Platform.OS === "web" ? (await fetch(uri)).blob() : new File(uri);
}
