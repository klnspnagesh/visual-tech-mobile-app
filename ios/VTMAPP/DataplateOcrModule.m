#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(DataplateOcr, NSObject)

RCT_EXTERN_METHOD(recognizeText:(NSString *)imagePath
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(recognizeTextRotated:(NSString *)imagePath
                  degrees:(NSInteger)degrees
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end
