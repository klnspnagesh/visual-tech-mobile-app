#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(ImagePreprocessor, NSObject)

RCT_EXTERN_METHOD(preprocessImage:(NSString *)base64Image
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end
