import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import {useRef, useEffect, useState} from 'react';
import {Button, FlatList, StyleSheet, TouchableOpacity, View} from 'react-native';
import PhotoPreviewSection from "@/components/PhotoPreview";
import {AntDesign} from "@expo/vector-icons";



export default function App() {
    const [facing, setFacing] = useState<CameraType>('back');
    const [permission, requestPermission] = useCameraPermissions();
    const [photo, setPhoto]=useState<any>(null);
    const cameraRef = useRef<CameraView | null>(null);

    if (!permission) {
        return <View />;
    }

    if (!permission.granted) {
        // Camera permissions are not granted yet.
        return (
            <View style={styles.container}>
                <Button onPress={requestPermission} title="grant permission" />
            </View>
        );
    }


    function toggleCameraFacing() {
        setFacing(current => (current === 'back' ? 'front' : 'back'));
    }

    const handleTakePhoto = async () => {
        if(cameraRef.current) {
            const options = {
                quality: 100,
                base64: true,
                exif: false,
            };
            const takedPhoto = await cameraRef.current.takePictureAsync(options);

        setPhoto(takedPhoto);
        }
    } ;
    const handleRetakePhoto = () => setPhoto(null);

    if(photo) {
        return(
            <PhotoPreviewSection photo={photo} handleRetakePhoto={handleRetakePhoto} />
        )
    }

    return (
        <View style={styles.container}>
            <CameraView style={styles.camera} facing={facing} ref={cameraRef}/>
            <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.button} onPress={toggleCameraFacing}>
                    <AntDesign name='retweet' size={44} color='white' />
                </TouchableOpacity>
                <TouchableOpacity style={styles.button} onPress={handleTakePhoto}>
                    <AntDesign name='camera' size={44} color='white' />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
    },
    camera: {
        flex: 1,
    },
    buttonContainer: {
        position: 'absolute',
        bottom: 64,
        flexDirection: 'row',
        backgroundColor: 'transparent',
        width: '100%',
        paddingHorizontal: 64,
    },
    button: {
        flex: 0.9,
        alignSelf: 'flex-end',
        alignItems: 'center',
        marginHorizontal: 10,
        backgroundColor: 'gray',
        borderRadius: 10,
    },

});
