import {View,Pressable} from 'react-native';
import React, {useEffect, useRef, useState} from 'react';
// import {
//   TwilioVideoLocalView,
//   TwilioVideoParticipantView,
//   TwilioVideo,
// } from 'react-native-twilio-video-webrtc';
import {VideoroomStyle} from './VideoroomStyle';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {
  VC_CALL,
  VC_CAMERA_REV,
  VC_ICON_SIZE,
  VC_MIC,
  VC_MIC_OFF,
  VC_ROOM_CONNECT,
  VC_ROOM_CONNECTING,
} from '../../../utils/constants';
import {increaseIconSize} from '../../../utils/Values';
import {useFontSize} from '../../../components/FontSizeContext';
import { communication_test_ids } from '../../../utils/AutomationTestId';

const Videoroom = ({route, navigation}) => {
  const {iconSize} = useFontSize();
  const {roomName, token} = route.params;
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [status, setStatus] = useState('disconnected');
  const [videoTracks, setVideoTracks] = useState(new Map());
  const twilioVideo = useRef(null);
  const [showBtn, setShowBtn] = useState(false);

  useEffect(() => {
    twilioVideo.current.connect({
      roomName: roomName,
      accessToken: token,
      enableNetworkQualityReporting: true,
      dominantSpeakerEnabled: true,
      enableAudio: true,
      enableVideo: true,
      enableRemoteAudio: true,
      audio: {
        noiseCancellation: true,
        // Other audio settings...
      },
    });
    showButtonsFun();
    setStatus('connecting');
    _onRoomDidConnect();
    _onRoomDidFailToConnect();
  }, [token, roomName]);

  const _onEndButtonPress = () => {
    twilioVideo.current.disconnect();
    navigation.goBack();
  };

  const _onMuteButtonPress = () => {
    twilioVideo.current
      .setLocalAudioEnabled(!isAudioEnabled)
      .then(isEnabled => setIsAudioEnabled(isEnabled));
  };

  const _onFlipButtonPress = () => {
    twilioVideo.current.flipCamera();
  };

  const _onRoomDidConnect = () => {
    setStatus('connected');
  };

  const _onRoomDidDisconnect = ({error}) => {
    setStatus('disconnected');
  };

  const _onRoomDidFailToConnect = error => {
    setStatus('disconnected');
  };

  const _onParticipantAddedVideoTrack = ({participant, track}) => {
    setVideoTracks(
      new Map([
        ...videoTracks,
        [
          track.trackSid,
          {participantSid: participant.sid, videoTrackSid: track.trackSid},
        ],
      ]),
    );
  };

  const _onParticipantRemovedVideoTrack = ({participant, track}) => {
    const newVideoTracks = new Map(videoTracks);
    newVideoTracks.delete(track.trackSid);
    setVideoTracks(newVideoTracks);
    if (newVideoTracks.size === 0) {
      _onEndButtonPress();
    }
  };

  const _onNetworkLevelChanged = ({participant, isLocalUser, quality}) => {};

  const _onDominantSpeakerDidChange = ({roomname, roomSid, participant}) => {};
  const showButtonsFun = () => {
    setShowBtn(true);
    setTimeout(() => {
      setShowBtn(false);
    }, 10000);
  };

  return (
    <View style={VideoroomStyle.container}>
      {(status === VC_ROOM_CONNECT || status === VC_ROOM_CONNECTING) && (
        <View style={VideoroomStyle.callContainer}>
          {status === VC_ROOM_CONNECT && (
            <Pressable
            testID={communication_test_ids.video_room_grid}
            accessible={true}
            accessibilityLabel={communication_test_ids.video_room_grid}
              style={VideoroomStyle.remoteGrid}
              onPress={showButtonsFun}>
              {/* {Array.from(videoTracks, ([trackSid, trackIdentifier]) => {
                return (
                  <TwilioVideoParticipantView
                    scaleType="fill"
                    style={VideoroomStyle.remoteVideo(videoTracks.size)}
                    key={trackSid}
                    trackIdentifier={trackIdentifier}
                  />
                );
              })} */}
            </Pressable>
          )}
          {showBtn && (
            <View style={VideoroomStyle.optionsContainer}>
              <Pressable
              testID={communication_test_ids.video_room_mute}
              accessible={true}
              accessibilityLabel={communication_test_ids.video_room_mute}
                style={VideoroomStyle.optionButton}
                hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}
                onPress={_onMuteButtonPress}>
                <Icon
                  name={isAudioEnabled ? VC_MIC : VC_MIC_OFF}
                  size={increaseIconSize(VC_ICON_SIZE, iconSize)}
                  color={Colors.white}
                />
              </Pressable>
              <Pressable
              testID={communication_test_ids.video_room_end_call}
              accessible={true}
              accessibilityLabel={communication_test_ids.video_room_end_call}
                hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}
                style={VideoroomStyle.optionEndButton}
                onPress={_onEndButtonPress}>
                <Icon
                  name={VC_CALL}
                  size={increaseIconSize(VC_ICON_SIZE, iconSize)}
                  color={Colors.white}
                  style={VideoroomStyle.callIconStyle}
                />
              </Pressable>
              <Pressable
               testID={communication_test_ids.video_room_flip_camera}
               accessible={true}
               accessibilityLabel={communication_test_ids.video_room_flip_camera}
                style={VideoroomStyle.optionButton}
                hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}
                onPress={_onFlipButtonPress}>
                <Icon
                  name={VC_CAMERA_REV}
                  size={increaseIconSize(VC_ICON_SIZE, iconSize)}
                  color={Colors.white}
                />
              </Pressable>
            </View>
          )}
          {/* <TwilioVideoLocalView
            enabled={true}
            style={VideoroomStyle.localVideo}
            applyZOrder={true}
          /> */}
        </View>
      )}

      {/* <TwilioVideo
        ref={twilioVideo}
        onRoomDidConnect={_onRoomDidConnect}
        onRoomDidDisconnect={_onRoomDidDisconnect}
        onRoomDidFailToConnect={_onRoomDidFailToConnect}
        onParticipantAddedVideoTrack={_onParticipantAddedVideoTrack}
        onParticipantRemovedVideoTrack={_onParticipantRemovedVideoTrack}
        onNetworkQualityLevelsChanged={_onNetworkLevelChanged}
        onDominantSpeakerDidChange={_onDominantSpeakerDidChange}
      /> */}
    </View>
  );
};

export default Videoroom;
