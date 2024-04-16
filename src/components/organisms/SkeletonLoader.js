import {View} from 'react-native';
import React from 'react';
import {createShimmerPlaceholder} from 'react-native-shimmer-placeholder';
import LinearGradient from 'react-native-linear-gradient';

const ShimmerPlaceholder = createShimmerPlaceholder(LinearGradient);

export const MessageListLoader = () => {
  return (
    <View
      style={{
        flex: 1,
        marginTop: 14,
        marginBottom: 10,
      }}>
      {/* 1st row */}
      <View
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexDirection: 'row',
        }}>
        <View>
          <ShimmerPlaceholder
            style={{
              backgroundColor: 'gray',
              left: '4%',
              borderRadius: 3,
              width: '80%',
              height: 20,
            }}
          />
        </View>

        <View>
          <ShimmerPlaceholder
            style={{
              backgroundColor: 'gray',
              left: '80%',
              borderRadius: 3,
              width: '10%',
              height: 10,
            }}
          />
        </View>
      </View>

      {/* 2nd row */}
      <View
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexDirection: 'row',
        }}>
        <View style={{marginTop: '1.5%'}}>
          <ShimmerPlaceholder
            style={{
              backgroundColor: 'gray',
              left: '4%',
              borderRadius: 3,
              width: '90%',
              height: 15,
            }}
          />
        </View>

        <View>
          <ShimmerPlaceholder
            style={{
              backgroundColor: 'gray',
              left: '50%',
              borderRadius: 3,
              width: '40%',
              height: 22,
            }}
          />
        </View>
      </View>

      {/* 3rd row */}
      <View style={{marginTop: '0.8%'}}>
        <ShimmerPlaceholder
          style={{
            backgroundColor: 'gray',
            left: '2%',
            borderRadius: 3,
            width: '80%',
            height: 15,
          }}
        />
      </View>

      {/* 4th row */}
      <View
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: '0.8%',
        }}>
        <View>
          <ShimmerPlaceholder
            style={{
              backgroundColor: 'gray',
              left: '4%',
              borderRadius: 3,
              width: '75%',
              height: 15,
            }}
          />
        </View>

        <View
          style={{
            display: 'flex',
            justifyContent: 'space-around',
            flexDirection: 'row',
            width: '25%',
            left: '19%',
          }}>
          <View>
            <ShimmerPlaceholder
              style={{
                backgroundColor: 'gray',
                //  left:'90%',
                borderRadius: 3,
                width: '10%',
                height: 20,
              }}
            />
          </View>

          <View>
            <ShimmerPlaceholder
              style={{
                backgroundColor: 'gray',
                //  left:'90%',
                borderRadius: 3,
                width: '10%',
                height: 20,
              }}
            />
          </View>

          <View>
            <ShimmerPlaceholder
              style={{
                backgroundColor: 'gray',
                //  left:'90%',
                borderRadius: 3,
                width: '10%',
                height: 20,
              }}
            />
          </View>
        </View>
      </View>

      {/* 5th row */}
      <View
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          flexDirection: 'row',
          marginTop: '1.3%',
        }}>
        <View>
          <ShimmerPlaceholder
            style={{
              backgroundColor: 'gray',
              borderRadius: 3,
              width: 90,
              height: 22,
            }}
          />
        </View>

        <View>
          <ShimmerPlaceholder
            style={{
              backgroundColor: 'gray',
              borderRadius: 3,
              width: 90,
              height: 22,
            }}
          />
        </View>

        <View>
          <ShimmerPlaceholder
            style={{
              backgroundColor: 'gray',
              borderRadius: 3,
              width: 90,
              height: 22,
            }}
          />
        </View>
      </View>

      {/* 6rd row */}
      <View style={{marginTop: '1.2%'}}>
        <ShimmerPlaceholder
          style={{
            backgroundColor: 'gray',
            left: '2%',
            borderRadius: 3,
            width: '80%',
            height: 20,
          }}
        />
      </View>
    </View>
  );
};
