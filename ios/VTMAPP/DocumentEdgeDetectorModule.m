#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(DocumentEdgeDetector, NSObject)

RCT_EXTERN_METHOD(detectAndCrop:(NSString *)imagePath
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end
