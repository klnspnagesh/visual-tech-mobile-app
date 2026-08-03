#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(DataplateOcr, NSObject)

RCT_EXTERN_METHOD(recognizeText:(NSString *)imagePath
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end
