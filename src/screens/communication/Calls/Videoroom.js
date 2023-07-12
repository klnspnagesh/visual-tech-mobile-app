import {View, Text, TouchableOpacity} from 'react-native';
import React, {useEffect, useRef, useState} from 'react';
import {
  TwilioVideoLocalView,
  TwilioVideoParticipantView,
  TwilioVideo,
} from 'react-native-twilio-video-webrtc';
import {VideoroomStyle} from './VideoroomStyle';

const Videoroom = ({route, navigation}) => {
  const {roomName, token} = route.params;
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [status, setStatus] = useState('disconnected');
  const [videoTracks, setVideoTracks] = useState(new Map());
  const twilioVideo = useRef(null);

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
    console.log('_onRoomDidConnect');
    setStatus('connected');
  };

  const _onRoomDidDisconnect = ({error}) => {
    console.log('ERROR: ', error);

    setStatus('disconnected');
  };

  const _onRoomDidFailToConnect = error => {
    console.log('ERROR: ', error);

    setStatus('disconnected');
  };

  const _onParticipantAddedVideoTrack = ({participant, track}) => {
    console.log('onParticipantAddedVideoTrack: ', participant, track);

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
    console.log('onParticipantRemovedVideoTrack: ', participant, track);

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

  return (
    <View style={VideoroomStyle.container}>
      {(status === 'connected' || status === 'connecting') && (
        <View style={VideoroomStyle.callContainer}>
          {console.log(videoTracks)}
          {status === 'connected' && (
            <View style={VideoroomStyle.remoteGrid}>
              {Array.from(videoTracks, ([trackSid, trackIdentifier]) => {
                console.log(videoTracks);
                return (
                  <TwilioVideoParticipantView
                    scaleType="fill"
                    style={VideoroomStyle.remoteVideo}
                    key={trackSid}
                    trackIdentifier={trackIdentifier}
                  />
                );
              })}
            </View>
          )}
          <View style={VideoroomStyle.optionsContainer}>
            <TouchableOpacity
              style={VideoroomStyle.optionButton}
              onPress={_onEndButtonPress}>
              <Text style={VideoroomStyle.buttonText}>End</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={VideoroomStyle.optionButton}
              onPress={_onMuteButtonPress}>
              <Text style={VideoroomStyle.buttonText}>
                {isAudioEnabled ? 'Mute' : 'Unmute'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={VideoroomStyle.optionButton}
              onPress={_onFlipButtonPress}>
              <Text style={VideoroomStyle.buttonText}>Flip</Text>
            </TouchableOpacity>
            <TwilioVideoLocalView
              enabled={true}
              style={VideoroomStyle.localVideo}
              applyZOrder={true}
            />
          </View>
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
