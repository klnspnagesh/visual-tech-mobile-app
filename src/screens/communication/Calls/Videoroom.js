import {View, TouchableOpacity} from 'react-native';
import React, {useEffect, useRef, useState} from 'react';
import {
  TwilioVideoLocalView,
  TwilioVideoParticipantView,
  TwilioVideo,
} from 'react-native-twilio-video-webrtc';
import {VideoroomStyle} from './VideoroomStyle';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';

const Videoroom = ({route, navigation}) => {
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
  };

  const _onNetworkLevelChanged = ({participant, isLocalUser, quality}) => {
    console.log(
      'Participant',
      participant,
      'isLocalUser',
      isLocalUser,
      'quality',
      quality,
    );
  };

  const _onDominantSpeakerDidChange = ({roomname, roomSid, participant}) => {
    console.log(
      'onDominantSpeakerDidChange',
      `roomName: ${roomname}`,
      `roomSid: ${roomSid}`,
      'participant:',
      participant,
    );
  };
  const showButtonsFun = () => {
    setShowBtn(true);
    setTimeout(() => {
      setShowBtn(false);
    }, 10000);
  };

  return (
    <View style={VideoroomStyle.container}>
      {(status === 'connected' || status === 'connecting') && (
        <View style={VideoroomStyle.callContainer}>
          {status === 'connected' && (
            <TouchableOpacity
              style={VideoroomStyle.remoteGrid}
              onPress={showButtonsFun}>
              {Array.from(videoTracks, ([trackSid, trackIdentifier]) => {
                return (
                  <TwilioVideoParticipantView
                    scaleType="fill"
                    style={VideoroomStyle.remoteVideo(videoTracks.size)}
                    key={trackSid}
                    trackIdentifier={trackIdentifier}
                  />
                );
              })}
            </TouchableOpacity>
          )}
          {showBtn && (
            <View style={VideoroomStyle.optionsContainer}>
              <TouchableOpacity
                style={VideoroomStyle.optionButton}
                onPress={_onMuteButtonPress}>
                <Icon
                  name={isAudioEnabled ? 'mic' : 'mic-off'}
                  size={25}
                  color={Colors.white}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={VideoroomStyle.optionEndButton}
                onPress={_onEndButtonPress}>
                <Icon
                  name={'call'}
                  size={25}
                  color={Colors.white}
                  style={{transform: [{rotate: '135deg'}]}}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={VideoroomStyle.optionButton}
                onPress={_onFlipButtonPress}>
                <Icon name={'camera-reverse'} size={25} color={Colors.white} />
              </TouchableOpacity>
            </View>
          )}
          <TwilioVideoLocalView
            enabled={true}
            style={VideoroomStyle.localVideo}
            applyZOrder={true}
          />
        </View>
      )}

      <TwilioVideo
        ref={twilioVideo}
        onRoomDidConnect={_onRoomDidConnect}
        onRoomDidDisconnect={_onRoomDidDisconnect}
        onRoomDidFailToConnect={_onRoomDidFailToConnect}
        onParticipantAddedVideoTrack={_onParticipantAddedVideoTrack}
        onParticipantRemovedVideoTrack={_onParticipantRemovedVideoTrack}
        onNetworkQualityLevelsChanged={_onNetworkLevelChanged}
        onDominantSpeakerDidChange={_onDominantSpeakerDidChange}
      />
    </View>
  );
};

export default Videoroom;
